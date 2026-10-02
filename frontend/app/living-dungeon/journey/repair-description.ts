import type {Thing,World} from './engine';
import {looseMaterial} from './world-rules';
import {worksPowered} from './deep-rules';
import {foundryCooled,forgeReady} from './heart-rules';

/** Presentation only. Availability and material properties matter, not a recipe name. */
export function repairSupplies(w:World,target:string){
  const local=w.things.filter(t=>(t.room===w.room||t.room==='party')&&t.tags.includes('portable')&&looseMaterial(w,t));
  const parts=local.filter(t=>target==='foundry-forge'?t.tags.includes('metal'):target==='lift-winch'?t.tags.some(tag=>tag==='metal'||tag==='flexible'):t.tags.includes('wooden'));
  const tools=local.filter(t=>t.tags.includes('metal')&&t.tags.includes('tool')||target!=='stores-door'&&w.living?.functions[t.id]?.includes('lever'));
  return {parts,tools};
}
export function loadingRampState(w:Pick<World,'things'|'living'|'attachments'>){
  return w.living?.links.some(l=>l.target==='stores-door'&&l.kind==='tether')?'rope':w.things.find(t=>t.id==='stores-door')?.tags.includes('broken')?'broken':'repaired';
}
export function repairDescription(w:World,t:Thing):string|null{
  if(!w.living)return null;
  const part=w.things.find(p=>p.id===w.attachments.find(a=>a.target===t.id&&a.mode==='brace')?.material);
  const fitted=part?` Fitted part: ${part.name}. It stays here. Removing it stops this repair; the tool used to fit it is not part of the machine.`:'';
  if(t.id==='stores-door'){
    if(loadingRampState(w)==='rope')return 'The wooden ramp is still collapsed. Your secured line provides a climbing route past it; removing the line makes the crossing unsafe again.';
    return t.tags.includes('broken')?'The loading ramp beyond the gate has collapsed. Fit a loose wooden part with a separate intact metal tool, or secure a flexible line and attempt the climb. Choose the actual part and tool; you keep the tool.':`The loading ramp is repaired.${fitted} ${t.tags.includes('open')?'The onward gate is open.':'The onward gate is closed.'}`;
  }
  if(t.id==='works-pump')return t.tags.includes('broken')?'The pump is broken. Choose one loose wooden part and a separate intact metal tool or working lever. The part stays fitted; you keep the tool.':`${worksPowered(w)?'The repaired pump is sending water power to the Old Lift.':'The pump is repaired, but no water power reaches the lift until the sluice stays turned.'}${fitted}`;
  if(t.id==='lift-winch')return t.tags.includes('broken')?`The manual winch is broken. Fit a strong flexible part by hand, or choose metal salvage and a separate intact metal tool or working lever. The part stays fitted; any tool is kept.${worksPowered(w)?' Water power already drives the lift.':''}`:`The repaired manual winch raises the lift without water power.${fitted}`;
  if(t.id==='foundry-forge'){
    if(t.tags.includes('broken'))return `${foundryCooled(w)?'The forge is cracked, but its fittings are cool.':'The forge is cracked and hot. First supply water from the working waterworks or pour a measure into the basin.'} Choose a loose metal patch and a separate intact metal tool or working lever. The patch stays fitted; you keep the tool.`;
    return `${forgeReady(w)?'The forge is repaired and cool enough to shape equipment from available materials.':'The forge is repaired, but needs cooling from the waterworks or a measure poured into the basin before you can work.'}${fitted}`;
  }
  return null;
}
