import { fireThrow } from "./projectiles";
import { isConstruction } from "./construction";
/** Versioned living-world rules; the replay boundary preserves historical outcomes. */
import { itemOwner, type GiftDeed } from "./item-agreements";
import { currentRules, looseMaterial, personalMaterial, characterCapabilities, investigateSound } from "./world-rules";
import type { Effect, Proposal, Thing, World } from "./engine";
import { vitality, opponents } from "./combat";
import { roomLayout, BENCH_POSITION } from "./scene-layout";
import { floorDistance, type Point } from "./navigation";
import { roomDefinition } from "./rooms";

export type FunctionKind = "screen" | "lever" | "lure" | "brace" | "heat-guard" | "heavy-pry";
export type LivingState = {
  rules?: 5 | 6 | 7 | 8 | 9 | 10 | 11; updates?: string[];
  suspicion: number[]; notes: { id: string; text: string; turn: number }[];
  facts: string[]; links: { material: string; target: string; kind: "disguise" | "restraint" | "tether" }[];
  functions: Record<string, FunctionKind[]>;
  debts: { id: string; person: string; condition: "return-item" | "bring-item" | "no-fire" | "spare"; item: string; status: "active" | "kept" | "broken" | "released"; text: string }[];
  gifts?: Record<string, GiftDeed>;
  trust: Record<string, number>; rested: boolean; opening: string | null;
};
export const livingKinds = ["connect", "trigger", "repair", "climb", "remember", "forget", "promise", "rest", "reflect"] as const;
export const newLiving = (): LivingState => ({ suspicion:[0,0,0,0],notes:[],facts:[],links:[],functions:{},debts:[],trust:{},rested:false,opening:null });
export function beginLiving(w: World): World {
  w.living = newLiving();
  const gate=w.things.find(t=>t.id==="stores-door")!;
  gate.tags=["wooden","broken"];
  gate.description="The loading ramp beyond this gate has collapsed. Repair it with boards and a carried metal tool, or rig a flexible safety line and attempt the climb. Kevin has spare materials.";
  w.things.push({id:"stores-boards",name:"Spare ramp boards",kind:"object",room:1,place:"table",tags:["wooden","portable"],description:"Stout spare boards. With Kevin’s hammer they can repair the loading ramp, or become a screen or brace."});
  w.things.find(t=>t.id==="milo")!.description+=" Milo can explain the map and the damaged loading ramp. Ask him for a second opinion.";
  return w;
}
const local=(w:World)=>w.things.filter(t=>t.room===w.room||t.room==="party");
const intact=(t:Thing)=>!t.tags.some(tag=>tag==="broken"||tag==="burning");
const get=(w:World,id:string)=>{const t=local(w).find(t=>t.id===id);if(!t)throw new Error("Choose a person or object in this room.");return t;};
const held=(t:Thing)=>["player","milo"].includes(t.place);
const available=(w:World,t:Thing)=>currentRules(w)?looseMaterial(w,t):t.kind==="object"&&intact(t)&&["entry","table","gate","player","milo"].includes(t.place)&&!w.attachments.some(a=>a.material===t.id||a.target===t.id)&&!w.living!.links.some(a=>a.material===t.id);
export function functionsFor(inputs: Thing[]): FunctionKind[] {
  const traits=new Set(inputs.flatMap(t=>t.tags));
  return [traits.has("wooden")&&traits.has("cloth")?"screen":null,
    traits.has("metal")&&traits.has("wooden")?"lever":null,
    traits.has("metal")&&traits.has("flexible")?"lure":null,
    traits.has("wooden")?"brace":null].filter((f):f is FunctionKind=>!!f);
}
/** Campaign tools retain the leverage of their real rigid wood even when padded.
 * Explicit tool traits express the shape; names never grant a capability. */
function constructionFunctions(w: World, e: Effect): FunctionKind[] {
  const woodenTool = w.campaign?.version === 1 && e.kind === "craft" && e.traits.includes("wooden") && e.traits.includes("tool");
  const inputs = e.materials.map(id => get(w, id)), functions = functionsFor(inputs);
  if (woodenTool && inputs.some(t => t.tags.includes("wooden")) && !functions.includes("lever")) functions.push("lever");
  return functions;
}
export const CAMPAIGN_CONSTRUCTION_INSTRUCTIONS = `
Campaign construction extension: a craft made with a real rigid wooden component and traits including wooden,tool,portable can be a working wooden lever, including when wrapped or padded with cloth. A name alone grants nothing; soft cloth or food alone cannot become a lever. Preserve the player's chosen design and consume its actual components. Use craft followed by unshackle(target:milo,materials:[$craft:1]) when the player asks to build it and force Milo's chain; do not replace it with raw boards, the key or equipped sword. Construction and use remain separate real steps, with normal gathering, guarded contact and failure. Forcing the chain is bold even with a key available. A failed forcing attempt with a non-metal wooden constructed lever splinters that tool and leaves the chain locked; consumed components do not reappear. This extends only the marked campaign; other journeys keep their original material inference.
`;
export function validateLivingEffect(w:World,e:Effect) {
  if(!w.living)return;
  if(!["trigger","detach","place"].includes(e.kind)&&e.materials.some(id=>w.living!.links.some(a=>(a.material===id || currentRules(w)&&a.target===id))))throw new Error("That material is already in use. Detach it before using it for something else.");
  if(e.kind==="move"&&w.living.links.some(a=>a.material===e.target))throw new Error("Detach that material before moving it separately.");
  if(currentRules(w) && e.kind==="tag" && e.enabled && ["bound","disguised"].includes(e.tag) && !get(w,e.target).tags.includes(e.tag) && !personalMaterial(w,e))throw new Error(e.tag==="bound"?"Restraints need available loose rope. Detach occupied material before reusing it.":"A disguise needs loose clothing in your satchel. Detach occupied clothing first.");
  if(isConstruction(e)) {
    const inputs=e.materials.map(id=>get(w,id)), fs=constructionFunctions(w,e);
    if(e.traits.includes("barrier")&&!fs.includes("screen")&&!fs.includes("brace"))throw new Error("A barrier needs sturdy wood, or cloth supported by wood. Food cannot support a screen.");
    if(e.traits.includes("tool")&&!inputs.some(t=>t.tags.includes("metal")||t.tags.includes("wooden")))throw new Error("A usable tool needs a rigid metal or wooden component.");
  }
  if((e.kind==="consume"||isConstruction(e))&&w.living.links.some(a=>(isConstruction(e)?e.materials:[e.target]).includes(a.material)))throw new Error("Release that material from its current use before consuming it.");
  if(currentRules(w) && e.kind==="consume" && w.living.links.some(a=>a.target===e.target))throw new Error("Detach the connected material before using up its target.");
  if(e.kind==="tag"&&e.enabled&&e.tag==="disguised"&&e.target!=="player")throw new Error("Dress yourself using a carried cloak; dressing another person needs their cooperation first.");
  if(e.kind==="tag"&&e.enabled&&e.tag==="open"&&e.target==="stores-door"&&get(w,e.target).tags.includes("broken"))throw new Error("The loading ramp has collapsed. Repair it with boards and a metal tool, or attempt a rope-assisted climb.");
}
export function afterLivingEffect(before:World,next:World,e:Effect,changes:string[]) {
  const l=next.living;if(!l)return;
  if(isConstruction(e)) {
    const made=next.things.find(t=>!before.things.some(b=>b.id===t.id));
    if(made){l.functions[made.id]=constructionFunctions(before,e);changes.push(`${made.name} can ${l.functions[made.id].map(f=>({screen:"block a line of sight when placed on the floor",lever:"pry open a gate or release a chain",lure:"make a sound you can trigger remotely",brace:"support a damaged ramp or hold a gate","heat-guard":"protect your hands at hot controls","heavy-pry":"break heavy machinery"}[f])).join("; ")||"be used according to its materials"}.`);}
  }
  if(e.kind==="tag"&&e.enabled&&e.tag==="disguised") {
    const cloth=currentRules(before)?personalMaterial(before,e):local(before).find(t=>held(t)&&t.tags.includes("cloth")&&available(before,t));
    if(cloth)l.links.push({kind:"disguise",target:e.target,material:cloth.id});
  }
  if(e.kind==="tag"&&e.enabled&&e.tag==="bound") {
    const rope=before.things.find(t=>!next.things.some(n=>n.id===t.id)&&t.tags.includes("flexible"));
    if(rope){next.things.push({...rope,place:e.target as Thing["place"],room:get(next,e.target).room});l.links.push({kind:"restraint",target:e.target,material:rope.id});}
  }
  maintainLivingLinks(next,changes);
  if(currentRules(next) && e.kind==="move") reopenLoan(next,e.target,changes);
  for(const d of l.debts.filter(d=>d.status==="active")) {
    const item=next.things.find(t=>t.id===d.item);
    const broken=d.condition==="no-fire"&&(e.kind==="tag"&&e.tag==="burning"&&e.enabled||fireThrow(before,e))||d.condition==="spare"&&["strike","disarm","throw"].includes(e.kind)&&e.target===d.person||["return-item","bring-item"].includes(d.condition)&&(!item||item.tags.includes("broken"));
    const kept=["return-item","bring-item"].includes(d.condition)&&item?.place===d.person&&e.kind==="move"&&e.target===d.item;
    if(broken||kept){d.status=broken?"broken":"kept";l.trust[d.person]=(l.trust[d.person]??0)+(kept?1:-1);changes.push(`Promise ${d.status}: ${d.text}`);if(broken){const person=next.things.find(t=>t.id===d.person);if(person)person.tags=person.tags.filter(t=>t!=="friendly");}}
  }
}
export function applyLivingEffect(w:World,e:Effect,p:Proposal,changes:string[]):boolean {
  if(!(livingKinds as readonly string[]).includes(e.kind))return false;
  const l=w.living;if(!l)throw new Error("This action is available in a new Living Dungeon journey.");
  if(e.kind==="reflect") {
    if(!e.text.trim()||e.text.length>240)throw new Error("Tilly needs one short, grounded reply.");
    changes.push(`Tilly: “${e.text.trim()}”`);return true;
  }
  if(e.kind==="remember") {
    if(!e.text.trim()||e.text.length>240)throw new Error("Tell Tilly one short preference or correction to remember.");
    if(l.notes.length>=40)throw new Error("Tilly has 40 notes. Forget or correct an old note first.");
    const id=`note-${w.turn}-${Math.max(0,...l.notes.map(n=>Number(n.id.split("-").at(-1))||0))+1}`;l.notes.push({id,text:e.text.trim(),turn:w.turn});changes.push(`Tilly remembers: ${e.text.trim()}`);return true;
  }
  if(e.kind==="forget") {
    if(!l.notes.some(n=>n.id===e.target))throw new Error("Choose one of Tilly’s saved notes.");
    l.notes=l.notes.filter(n=>n.id!==e.target);changes.push("Tilly removes that note. Your actual past actions remain in the journal.");return true;
  }
  if(e.kind==="rest") {
    const kevin=get(w,"kevin");if(!kevin.tags.includes("friendly")||currentRules(w)&&!characterCapabilities(w,kevin.id).canSpeak||opponents(w).length||l.rested)throw new Error("Kevin can dress your wounds once, while he is willing to help and nobody is fighting.");
    const hp=vitality(w,"player");if(hp.health===hp.max)throw new Error("You are already unhurt. Save Kevin’s supplies for later.");
    w.combat??={health:{},engaged:[],disarmed:[],surrendered:[],openingTurn:null};w.combat.health.player=Math.min(hp.max,hp.health+8);l.rested=true;changes.push(`Kevin dresses your wounds. Your health: ${hp.health} → ${w.combat.health.player}/${hp.max}. His bandages are used up.`);return true;
  }
  if(e.kind==="promise") {
    const person=get(w,e.target);if(person.kind!=="person"||["player","milo"].includes(person.id)||person.tags.includes("bound")||currentRules(w)&&!characterCapabilities(w,person.id).canSpeak||p.risk==="safe")throw new Error("Offer a promise to a free person here. They may refuse.");
    if(!["return-item","bring-item","no-fire","spare"].includes(e.name))throw new Error("Offer to return or bring a real item, avoid new fires, or spare this person.");
    if((currentRules(w)?l.debts.filter(d=>d.status==="active"):l.debts).length>=40)throw new Error("Resolve an existing promise before taking on more obligations.");
    const item=e.materials[0]?get(w,e.materials[0]):undefined;
    if(["return-item","bring-item"].includes(e.name)&&(!item||item.kind!=="object"||!intact(item)||!item.tags.includes("portable")||item.place===person.id&&e.name==="bring-item"))throw new Error("Name a real portable item that can still be brought to this person.");
    if(l.debts.some(d=>d.status==="active"&&d.person===person.id&&d.condition===e.name&&d.item===(item?.id??"")))throw new Error("That promise is already active.");
    const text=e.name==="return-item"?`Return ${item!.name} intact to ${person.name} before escaping.`:e.name==="bring-item"?`Bring ${item!.name} to ${person.name} before escaping.`:e.name==="no-fire"?`Start no new fires until you escape, as promised to ${person.name}.`:`Do not attack ${person.name} during this expedition.`;
    l.debts.push({id:`debt-${w.turn}-${l.debts.length}`,person:person.id,condition:e.name as LivingState["debts"][number]["condition"],item:item?.id??"",status:"active",text});changes.push(`You promise ${person.name}: ${text}`);return true;
  }
  const target=get(w,e.target);
  if(e.kind==="repair"||e.kind==="climb") {
    if(target.id!=="stores-door"||!target.tags.includes("broken"))throw new Error("That route does not need a ramp repair or a safety line.");
    const material=e.materials[0]&&get(w,e.materials[0]);
    if(!material||!available(w,material))throw new Error("Choose an intact, loose material for the crossing.");
    if(e.kind==="repair") {
      if(!material.tags.includes("wooden")||!local(w).some(t=>held(t)&&intact(t)&&t.tags.includes("metal")&&t.tags.includes("tool")))throw new Error("Repair the ramp with wooden boards and a metal tool you carry. Kevin has a spare hammer.");
      w.attachments.push({material:material.id,target:target.id,mode:"brace"});material.place="gate";material.room=w.room;
      changes.push(`${material.name} forms a repaired ramp. The onward route is open.`);
    } else {
      if(!material.tags.includes("flexible")||p.risk!=="bold")throw new Error("A climb needs a flexible safety line and is a bold attempt. Repairing the ramp is safer.");
      material.place="gate";material.room=w.room;
      l.links.push({material:material.id,target:target.id,kind:"tether"});changes.push(`${material.name} secures a climbing route for you and Milo. The line stays fastened here.`);
    }
    target.tags=target.tags.filter(t=>t!=="broken");target.tags.push("open");return true;
  }
  if(e.kind==="connect") {
    const material=e.materials[0]&&get(w,e.materials[0]);
    if(!material||!available(w,material)||!material.tags.includes("flexible")||!available(w,target)||!target.tags.includes("metal")||material.id===target.id)throw new Error("Tie an available flexible cord to a loose metal sound-maker.");
    l.links.push({material:material.id,target:target.id,kind:"tether"});changes.push(`${material.name} is tied to ${target.name}. You can trigger its sound from elsewhere in this room.`);return true;
  }
  if(e.kind==="trigger") {
    const tether=l.links.find(a=>a.kind==="tether"&&a.target===target.id),lure=l.functions[target.id]?.includes("lure");
    if(!intact(target)||target.tags.includes("quiet")||!tether&&!lure)throw new Error("A remote sound needs a connected cord or a constructed metal-and-cord lure.");
    if(p.risk==="safe" && (!currentRules(w) || roomDefinition(w.room).watcher && characterCapabilities(w,roomDefinition(w.room).watcher!).canWatch))throw new Error("A watcher may ignore your lure. This is an uncertain attempt.");
    const guard=local(w).find(t=>t.id===roomDefinition(w.room).watcher&&!t.tags.includes("bound"));
    const point=roomLayout(w).pointFor(target.id), place=["entry","table","gate"].includes(target.place)?target.place:get(w,target.place).place;
    w.lastSound={source:target.id,place,point,turn:w.turn+1};
    if(currentRules(w)){changes.push(`${target.name} sounds remotely. ${investigateSound(w,roomDefinition(w.room).watcher,place)}`);return true;}
    if(guard){guard.place=place;guard.tags=[...new Set([...guard.tags,"distracted" as const])];}
    changes.push(`${target.name} sounds remotely. ${guard?`${guard.name} follows the sound.`:"Nobody is watching here."}`);return true;
  }
  return false;
}

const segmentNear=(a:Point,b:Point,p:Point,r:number)=>{
  const dx=b.left-a.left,dy=(b.top-a.top)*.667,px=p.left-a.left,py=(p.top-a.top)*.667;
  const t=(px*dx+py*dy)/(dx*dx+dy*dy||1);return t>.08&&t<.92&&Math.hypot(px-dx*t,py-dy*t)<r;
};
/** Actual placed screens block sight; carried material does not magically cover a room. */
export function screened(w:World,target="player",observer=roomDefinition(w.room).watcher):boolean {
  if(!w.living||!observer)return false;
  const layout=roomLayout(w),a=layout.pointFor(observer),b=layout.pointFor(target);
  if(segmentNear(a,b,BENCH_POSITION,9)&&w.things.find(t=>t.id===target)?.tags.includes("quiet"))return true;
  return local(w).some(t=>t.kind==="object"&&["entry","table","gate"].includes(t.place)&&intact(t)&&w.living!.functions[t.id]?.includes("screen")&&segmentNear(a,b,layout.pointFor(t.id),12));
}
export function livingAfterTurn(before:World,after:World,p:Proposal,success:boolean,changes:string[]) {
  const l=after.living;if(!l)return;
  l.suspicion[before.room]=after.alert;
  if(before.room!==after.room){after.alert=l.suspicion[after.room]??0;l.opening=null;}
  if(success&&p.effects.every(e=>e.kind==="wait"||e.kind==="say")&&!opponents(after).length&&after.alert>0){after.alert--;l.suspicion[after.room]=after.alert;changes.push("The tension in this room eases. Suspicion falls by 1.");}
  if(!success&&!opponents(after).length){l.opening=roomDefinition(after.room).watcher;changes.push("Tilly spots a hesitation. Your next risky attempt here has a better opening.");}
  else if(before.living?.opening)l.opening=null;
  if(after.won)for(const d of l.debts.filter(d=>d.status==="active")){d.status=["no-fire","spare"].includes(d.condition)?"kept":"broken";changes.push(`Promise ${d.status}: ${d.text}`);}
  const facts=changes.filter(s=>/Promise|promise|→|Freed|no longer bound|Report|report|repair|remembers/.test(s));
  l.facts=[...l.facts,...facts.map(s=>`Turn ${after.turn}: ${s}`)].slice(-60);
}
export function livingAdvice(w:World):string[] {
  if(!w.living||w.won)return [];
  const advice=[];
  if(!w.opening&&w.room===1&&get(w,"stores-door").tags.includes("broken"))advice.push("Milo: “The ramp has fallen. We could fit a loose wooden part with a separate metal tool and keep the tool. Or we could rig a line and climb.”");
  if(w.room===3){
    const kinds=w.reports.filter(r=>r.status==="sent").map(r=>r.kind),counters=w.echoReserve?kinds.filter(kind=>kind!=="fire"):kinds;
    if(w.echoReserve&&kinds.includes("fire"))advice.push("A fire report reached Echo. His knowledge alone does not remove smoke cover or prevent ignition; any response depends on his actual physical reserve and ability to use it.");
    if(counters.length||!kinds.length)advice.push(counters.length?`Echo has laid out counters to ${[...new Set(counters)].join(", ")}. Try a different method.`:"Echo has received no reports. Your earlier tricks remain unknown.");
    advice.push("Echo sets his weight behind each blow. A direct exchange is dangerous: guard to create an opening, disarm him, or use the room.");
  }
  return advice;
}
export function livingContext(w:World) {
  if(!w.living)return undefined;
  const layout=roomLayout(w),guard=roomDefinition(w.room).watcher;
  const debts=currentRules(w)?[...w.living.debts.filter(d=>d.status==="active"),...w.living.debts.filter(d=>d.status!=="active").slice(-20)]:w.living.debts;
  return {...w.living,debts,itemOwners:Object.fromEntries(local(w).filter(t=>t.kind==="object").map(t=>[t.id,itemOwner(w,t.id)])),...(currentRules(w)?{capabilities:local(w).filter(t=>t.kind==="person").map(t=>({id:t.id,...characterCapabilities(w,t.id)}))}:{}),playerScreened:screened(w),distanceToWatcher:guard?Math.round(floorDistance(layout.pointFor("player"),layout.pointFor(guard))):null,advice:livingAdvice(w)};
}

/** Recheck causes after automatic fires, travel and every physical effect. */
export function maintainLivingLinks(next:World,changes:string[]) {
  const l=next.living;if(!l)return;
  for(const link of [...l.links]) {
    const material=next.things.find(t=>t.id===link.material),target=next.things.find(t=>t.id===link.target);
    if(!material||!target||!intact(material)||currentRules(next)&&target.kind==="object"&&target.tags.includes("broken")||(link.kind==="disguise"&&(currentRules(next)?material.place!==link.target:!held(material)))||link.kind==="restraint"&&!target.tags.includes("bound")||link.kind==="disguise"&&!target.tags.includes("disguised")) {
      if(target){const tag=link.kind==="disguise"?"disguised":link.kind==="restraint"?"bound":null;if(tag)target.tags=target.tags.filter(t=>t!==tag);}
      if(target?.id==="stores-door" && link.kind==="tether") { target.tags=target.tags.filter(t=>t!=="open");target.tags.push("broken");changes.push("The climbing line no longer secures the crossing."); }
      if(currentRules(next)) releaseLivingMaterial(next,link);
      l.links=l.links.filter(a=>a!==link);changes.push(`The ${link.kind} ends: its material is no longer holding it in place.`);
    } else if(link.kind!=="disguise") { material.place=target.kind==="person"?target.id as Thing["place"]:target.place;material.room=target.room; }
  }
}

/** Detaching frees the component at its physical anchor, not in an NPC inventory. */
export function releaseLivingMaterial(w:World,link:LivingState["links"][number]) {
  const material=w.things.find(t=>t.id===link.material),target=w.things.find(t=>t.id===link.target);
  if(material&&target&&link.kind!=="disguise"){material.place=target.place;material.room=target.room;}
}
function reopenLoan(w:World,itemId:string,changes:string[]) {
  const l=w.living!,item=w.things.find(t=>t.id===itemId);
  const debt=[...l.debts].reverse().find(d=>d.condition==="return-item"&&d.item===itemId);
  if(debt?.status==="kept"&&!l.gifts?.[itemId]?.previousLoans.includes(debt.id)&&(!item||item.place!==debt.person||item.tags.includes("broken"))){
    debt.status="active";l.trust[debt.person]=(l.trust[debt.person]??0)-1;
    changes.push(`The loan is active again: ${debt.text}`);
  }
}
/** Applied once, after the exact legacy prefix. No old action is rerolled. */
export function adoptCurrentRules(w:World) {
  const l=w.living;if(!l||currentRules(w))return;
  l.rules=5;const changes:string[]=[],used=new Set(w.attachments.flatMap(a=>[a.material,a.target]));
  const kept:LivingState["links"]=[];
  for(const link of l.links){
    const target=w.things.find(t=>t.id===link.target);
    if(used.has(link.material)||used.has(link.target)){
      if(target&&link.kind!=="tether"&&!kept.some(k=>k.target===link.target&&k.kind===link.kind))target.tags=target.tags.filter(t=>t!==(link.kind==="restraint"?"bound":"disguised"));
      changes.push(`${target?.name??"That object"} loses a duplicated ${link.kind}; its material is already in use.`);
    }else{kept.push(link);used.add(link.material);if(target?.kind==="object")used.add(link.target);}
  }
  l.links=kept;maintainLivingLinks(w,changes);
  for(const person of w.things.filter(t=>t.kind==="person"&&t.tags.includes("disguised"))){
    if(!l.links.some(a=>a.kind==="disguise"&&a.target===person.id)){person.tags=person.tags.filter(t=>t!=="disguised");changes.push(`${person.name} has no disguise without clothing to support it.`);}
  }
  for(const item of new Set(l.debts.filter(d=>d.condition==="return-item").map(d=>d.item)))reopenLoan(w,item,changes);
  if(changes.length)l.updates=changes;
}
