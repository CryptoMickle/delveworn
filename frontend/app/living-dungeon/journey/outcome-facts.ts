import type {Thing, World} from "./engine";
import {worksPowered} from "./deep-rules";
import {escapeRoutesOpen, forgeReady, heartStopped} from "./heart-rules";
import type {FunctionKind} from "./living-world";
import {looseMaterial} from "./world-rules";

export type OutcomeFact = {text:string; index:number; priority:number};

/** Replace intermediate machine messages with facts checked against the final
 * world. This is a presentation projection: neither input is changed, and spoken
 * dialogue stays at its original position among the committed events. */
export function finalOutcomeFacts(world:World, changes:string[]) {
  const facts:OutcomeFact[]=[];
  const replaced=new Set<number>();
  const narrative=changes.map((text,index)=>({text,index})).filter(({text})=>!/: “/.test(text));
  const matching=(test:(text:string)=>boolean)=>narrative.filter(({text})=>test(text)).map(({index})=>index);
  const add=(indices:number[],text:string,priority=92)=>{
    if(!indices.length)return;
    facts.push({text,index:Math.max(...indices),priority});
    indices.forEach(index=>replaced.add(index));
  };
  const get=(id:string)=>world.things.find(thing=>thing.id===id);
  const support=(target:string)=>world.attachments.filter(a=>a.target===target&&a.mode==="brace").map(a=>get(a.material)).find(t=>t&&!t.tags.some(tag=>tag==="broken"||tag==="burning"));
  const recovered=(indices:number[])=>{
    for(const index of indices) {
      const match=/^You keep (.+) in your satchel after removing it\.$/.exec(changes[index]);
      if(!match)continue;
      const thing=world.things.find(t=>t.name===match[1]&&t.place==="player"&&t.room==="party");
      if(thing)add([index],`${thing.name} is back in your satchel.`,91);
    }
  };
  // A tool can be borrowed, used and returned within one request. The short
  // receipt describes its final location; the full journal keeps each handover.
  const releases=matching(text=>/^You (?:unlock Milo's shackle|force Milo's iron chain open) with .+\. Milo is free; you keep (?:the key|the tool)\.$/.test(text));
  for(const thing of world.things.filter(t=>t.kind==='object')) {
    const moves=matching(text=>text.startsWith(`${thing.name} → `));
    const releasedWith=releases.filter(index=>changes[index].includes(` with ${thing.name}.`));
    const repairTool=matching(text=>text.startsWith("You fit ")&&text.includes(` using ${thing.name}.`));
    const attached=world.attachments.find(a=>a.material===thing.id)??world.living?.links.find(a=>a.material===thing.id);
    if(moves.length&&attached) {
      const target=get(attached.target);
      add(moves,`${thing.name}: fitted to ${attached.target==='stores-door'?'the loading ramp':target?.name??'its support'}.`,94);
      continue;
    }
    if(moves.length<2 && !(moves.length && (releasedWith.length||repairTool.length)))continue;
    const location=thing.place==='player'?'in your satchel':thing.place==='milo'?'with Milo'
      :world.things.find(person=>person.kind==='person'&&person.id===thing.place)?.name;
    const where=location ? (thing.place==='player'||thing.place==='milo'?location:`with ${location}`)
      :thing.place==='table'?'at the worktable':thing.place==='gate'?'at the gate':thing.place==='entry'?'at the entrance':null;
    if(!where)continue;
    add(moves,thing.id==='key'&&thing.place==='gary' ? "Gary has the Iron key." : `${thing.name} is now ${where}.`,94);
    for(const index of releasedWith) {
      const milo=get('milo');
      if(milo) {
        const restraint=matching(text=>text===`${milo.name}: now bound.`||text===`${milo.name}: no longer bound.`);
        add([index,...restraint],milo.tags.includes('bound')?"Milo is restrained again.":"Milo is free.",100);
      }
    }
    for(const index of matching(text=>/^Promise kept:/.test(text)&&text.includes(thing.name==='Iron key'?'Gary’s key':thing.name)))add([index],thing.id==='key'?"Promise kept: key returned.":changes[index],93);
  }
  const ramp=matching(text=>/forms a repaired ramp\.|to the loading ramp using |^Removing its support leaves the ramp/.test(text));
  if(ramp.length&&get('stores-door')) {
    add(ramp,get('stores-door')!.tags.includes('broken')?'The loading ramp is broken.':'The loading ramp is repaired.',96);
    const part=support('stores-door');
    if(part&&!facts.some(f=>f.text.startsWith(`${part.name}: fitted`)))add(ramp,`${part.name}: fitted to the loading ramp.`,94);
  }
  // Ignore gathering: seeing a pump part in the satchel is not a repaired pump.
  const water=matching(text=>/^(?:The pump works\.|Water power now reaches the old lift\.|The repaired pump now powers the old lift\.|The unwedged sluice springs back\.|Sluice wheel:)/.test(text)
    || /(?:is fitted to (?:Working|Broken) water pump\.|to the water pump using |ties the sluice wheel in place\.|holds the sluice against the water\.|water pump stops working when its fitted part is removed\.)/.test(text)
    || /is no longer attached to (?:Sluice wheel|(?:Working|Broken) water pump)\./.test(text));
  if(water.length&&get("works-pump")&&get("works-sluice")) {
    add(water,worksPowered(world)?"The lift has water power.":get("works-pump")!.tags.includes("broken")?"The lift has no water power; the pump is broken.":"The pump is repaired, but the lift has no water power.");
    const brace=support("works-sluice");
    if(brace&&get("works-sluice")!.tags.includes("open"))add(water,`${brace.name} holds the sluice open; it stays in the waterworks.`,91);
    const part=support("works-pump");
    if(part&&water.some(index=>changes[index].includes(part.name)&&!/no longer attached/.test(changes[index])))add(water,`${part.name} stays fitted to the pump.`,90);
    const detached=matching(text=>/^You keep .+ in your satchel after removing it\.$/.test(text)&&water.some(index=>changes[index].startsWith(text.slice(9,text.indexOf(" in your satchel")))));
    recovered(detached);
  }
  const forge=matching(text=>/patches the forge\.|to the forge using |^Removing its patch leaves the forge cracked again\.|^The damaged fittings lose the stored cooling\.|is no longer attached to (?:Working|Cracked) forge\./.test(text));
  if(forge.length&&get("foundry-forge")) {
    add(forge,get("foundry-forge")!.tags.includes("broken")?"The forge is cracked.":forgeReady(world)?"The forge is repaired and cooled.":"The forge is repaired but needs cooling.");
    const part=support("foundry-forge");
    if(part)add(forge,`${part.name} stays fitted to the forge.`,90);
    const detached=matching(text=>/^You keep .+ in your satchel after removing it\.$/.test(text)&&forge.some(index=>changes[index].startsWith(text.slice(9,text.indexOf(" in your satchel")))));
    recovered(detached);
  }
  const heart=matching(text=>/^(?:The escape manifold turns\.|The emergency escape routes close again\.|The governor (?:opens|closes)\.|The heavy pry bar breaks the governor\.)/.test(text));
  if(heart.length&&get("heart-governor")&&get("heart-manifold")) {
    add(heart,get("heart-governor")!.tags.includes("broken")?"The machinery is permanently stopped.":heartStopped(world)?"The machinery is stopped and can be restarted.":"The machinery is running.",93);
    add(heart,escapeRoutesOpen(world)?"Emergency escape routes are open.":"Emergency escape routes are closed.",92);
  }
  for(const thing of world.things) {
    const functions=world.living?.functions[thing.id];
    if(!functions?.length)continue;
    const made=matching(text=>text.startsWith(`${thing.name} can `)||text.includes(` → ${thing.name}. `));
    if(!made.length)continue;
    add(made,constructionFact(world,thing,functions),94);
    const creation=made.map(index=>changes[index]).find(text=>text.includes(` → ${thing.name}. `));
    if(creation) {
      const materials=creation.slice(0,creation.indexOf(" → ")).split(" + ");
      add(made,`${materials.join(" and ")} were used to make ${thing.name}.`,91);
      for(const name of materials)if(!world.things.some(t=>t.name===name))for(const index of matching(text=>text.startsWith(`${name} → `)))replaced.add(index);
    }
  }
  // Gathering remains in the journal; the compact reply spends its space on
  // the checked result and occupied or consumed materials instead.
  if(facts.length)for(const {text,index} of narrative)if(/^You collect .+ to use in this attempt\.$/.test(text))replaced.add(index);
  const projected=changes.flatMap((line,index)=>[
    ...(replaced.has(index)?[]:[line]),
    ...facts.filter(fact=>fact.index===index).map(fact=>fact.text),
  ]);
  return {changes:projected,facts};
}

function constructionFact(world:World, thing:Thing, functions:FunctionKind[]):string {
  if(thing.tags.includes("broken"))return `${thing.name} is broken and cannot be used.`;
  if(thing.tags.includes("burning"))return `${thing.name} is burning; it cannot safely be used.`;
  const carried=thing.room==="party"&&(thing.place==="player"||thing.place==="milo")&&looseMaterial(world,thing);
  const location=thing.place==="player"?"in your satchel":thing.place==="milo"?"with Milo":"in the room";
  if(functions.includes("heat-guard"))return `${thing.name} is ${location}. ${carried?"It protects":"Carry it to protect"} your hands at the Heart’s hot controls.`;
  if(functions.includes("heavy-pry"))return `${thing.name} is ${location}. ${carried?"It can break":"Carry it to break"} heavy machinery in a bold attempt.`;
  const descriptions:Record<FunctionKind,string>={screen:"block sight when placed on the floor",lever:"pry a gate or release a chain",lure:"make a sound you can trigger remotely",brace:"support a damaged ramp or hold a gate","heat-guard":"protect your hands at hot controls","heavy-pry":"break heavy machinery"};
  return `${thing.name} is ${location}. It can ${functions.map(kind=>descriptions[kind]).join(" or ")}.`;
}
