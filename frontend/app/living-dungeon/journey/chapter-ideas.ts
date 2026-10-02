import {here,type World} from './engine';
import {repairSupplies,loadingRampState} from './repair-description';
import {deeperJourney} from './side-trip';
import {roomDefinition} from './rooms';
import {looseMaterial} from './world-rules';
import {itemOwner} from './item-agreements';
import {opponents,subdued} from './combat';
import {liftReady,worksPassable,worksCrossing,worksPowered} from './deep-rules';
import {foundryCooled,forgeReady,sealAuthority,heatGuard,heartStopped,escapeRoutesOpen} from './heart-rules';

const routes='Help me choose where to go next. Explain the open routes without moving us.';
const materials='What could we make from the loose materials still available here? Give me ideas without using anything.';

/** Editable invitations, not plans or promises of success. Never alter replayed data. */
export function chapterStartingIdeas(w:World):string[]|null {
  if(w.living&&w.room===1){
    const state=loadingRampState(w);
    return [state==='broken'?'How could we get past the collapsed ramp with the materials available here? Give me ideas without acting.':state==='rope'?'Explain what our climbing line is attached to and what happens if we take it back. Do not act yet.':'Explain which part supports the repaired ramp and what would happen if we reused it. Do not act yet.',materials,routes];
  }
  if(!deeperJourney(w)||w.room<6)return null;
  const things=here(w),get=(id:string)=>things.find(t=>t.id===id);
  const loose=(id:string)=>{const t=get(id);return t&&t.tags.includes('portable')&&looseMaterial(w,t)?t:undefined;};
  const carriedTool=things.some(t=>t.room==='party'&&['player','milo'].includes(t.place)&&looseMaterial(w,t)
    &&(t.tags.includes('metal')&&t.tags.includes('tool')||w.living?.functions[t.id]?.includes('lever')));
  const fighters=opponents(w);
  if(fighters.length)return [`Help me break off the fight with ${fighters.map(t=>t.name).join(' and ')}.`, 'Explain my options in this fight without taking an action.'];
  if(get('milo')?.tags.includes('bound'))return ['Help me free Milo using what we actually have here.', 'Explain what is holding Milo and what we could try. Do not act yet.'];
  if(w.room===6)return [worksPassable(w)||worksCrossing(w)
    ? 'Explain what is keeping the passage clear and whether it will stay clear when Milo leaves. Do not act yet.'
    : 'How could we cross the flood with the materials we actually have? Give me ideas without acting.',
    worksPowered(w)?'Explain what depends on the water power before we change the machinery. Do not act yet.':'Look at the pump and sluice. Explain what would restore water power without doing it yet.',routes];
  if(w.room===7){
    const thud=get('thud');
    return [thud&&!subdued(w,thud.id)?thud.tags.includes('bound')
      ? carriedTool?'Free Thud from his iron clasp with the metal tool we carry.':'Ask Thud about his clasp and what would help him.'
      : 'Ask Thud what he wants to do now that he is free.' : materials,routes];
  }
  if(w.room===8)return [liftReady(w)
    ? get(roomDefinition(w.room).door)?.tags.includes('open')?routes:'Open the lift exit.'
    : 'Look at the lift. Explain how our actual equipment and water power could get it moving. Do not act yet.',materials];
  if(w.room===9){
    const ideas:string[]=[];
    const tongs=loose('foundry-tongs'),metal=loose('foundry-metal'),cloth=loose('foundry-cloth');
    const supplies=repairSupplies(w,'foundry-forge');
    const patch=loose('foundry-patch')??supplies.parts.find(part=>supplies.tools.some(tool=>tool.id!==part.id));
    const repairTool=supplies.tools.find(tool=>tool.id!==patch?.id);
    if(!carriedTool&&tongs&&!get('foundry-forge')?.tags.includes('broken'))ideas.push('Pick up the forge tongs so I can work here.');
    if(!foundryCooled(w)){
      const water=things.find(t=>(t.water??0)>0&&looseMaterial(w,t));
      if(water&&get('foundry-basin'))ideas.push(`Pour one measure from ${water.name} into the cooling basin.`);
    }
    if(foundryCooled(w)&&get('foundry-forge')?.tags.includes('broken')&&repairTool&&patch)
      ideas.push(`Repair the forge using ${patch.name} as the part and ${repairTool.name} as the tool. Keep the tool.`);
    if(forgeReady(w)&&carriedTool&&metal){
      if(cloth)ideas.push('Make a heat guard from the spare iron blank and insulating cloth. Keep my working tools and carry the guard.');
      ideas.push('Make a heavy pry bar from the spare iron blank. Keep my working tools and carry the bar.');
    }
    const equipment=things.find(t=>looseMaterial(w,t)&&w.living?.functions[t.id]?.some(f=>f==='heat-guard'||f==='heavy-pry'));
    if(equipment)ideas.push(`What could we do with ${equipment.name}? Give me ideas without acting.`);
    return [...ideas,materials,routes].slice(0,4);
  }
  if(w.room===10){
    const ideas:string[]=[],seal=get('control-seal'),overseer=get('overseer'),register=get('office-register');
    const fitted=w.attachments.some(a=>a.material==='control-seal'&&a.target==='office-register');
    const usable=seal&&!seal.tags.some(t=>t==='broken'||t==='burning');
    if(fitted)ideas.push('Take the control seal out of the register and carry it with us.');
    else if(usable&&loose('control-seal')){
      if(['player','milo'].includes(seal.place)&&register&&!register.tags.some(t=>t==='broken'||t==='burning')&&!w.attachments.some(a=>a.target===register.id))
        ideas.push('Fit the control seal into the emergency register. Leave it fitted there.');
      else if(!['player','milo'].includes(seal.place))ideas.push('Pick up the control seal.');
    }else if(usable&&seal.place==='overseer'&&overseer&&!subdued(w,overseer.id))
      ideas.push(itemOwner(w,seal.id)==='player'?'Ask the Overseer to return my control seal.':'Ask the Overseer what he wants in exchange for the control seal.');
    if(overseer&&!subdued(w,overseer.id))ideas.push('Ask the Overseer what he knows about the machinery ahead.');
    return [...ideas,routes];
  }
  if(w.room===11){
    const ideas:string[]=[],authority=sealAuthority(w)||heatGuard(w),governor=get('heart-governor');
    if(authority||worksPowered(w))ideas.push(escapeRoutesOpen(w)?'Close the emergency escape routes. Leave the machinery as it is.':'Open the emergency escape routes. Leave the machinery as it is.');
    if(authority&&governor&&!governor.tags.includes('broken'))ideas.push(heartStopped(w)
      ? 'Restart the machinery without changing the escape routes.'
      : 'Stop the machinery without breaking the governor or changing the escape routes.');
    return [...ideas,'Explain what we can still change here with our current equipment. Do not act yet.',routes];
  }
  return null;
}
