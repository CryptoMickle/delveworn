import type {Proposal, Resolution, World} from './engine';
import {journeyLost} from './combat';
import {itemOwner} from './item-agreements';
import {openingSavedGoal} from './opening-story';
import {miloIsPresent} from './milo-wait';
import {characterCapabilities} from './world-rules';

export type RampDecision = {
  id: string;
  title: string;
  lines: string[];
  statedGoal?: string;
};
/** Optional presentation experiment, never a new outcome or saved world rule.
 * Call ONLY after a live action was committed. Persist the returned id in the
 * prototype's separate seen ledger before showing it; do not call from replay,
 * render or hydration. Read-only evidence does not create dialogue/permission. */
export function rampDecision(before:World, proposal:Proposal, outcome:Resolution, options:{enabled:boolean;seen:readonly string[]}):RampDecision|null {
  const after=outcome.world;
  if(!options.enabled||!before.campaign||!after.campaign||before.runId!==after.runId||before.room!==1||after.room!==1||after.turn<=before.turn||after.won||journeyLost(after))return null;
  const priorRamp=before.things.find(t=>t.id==='stores-door'),ramp=after.things.find(t=>t.id==='stores-door');
  if(!priorRamp?.tags.includes('broken')||!ramp||ramp.tags.some(tag=>tag==='broken'||tag==='burning')||!ramp.tags.includes('open'))return null;
  const repaired=(outcome.segments??[{before,proposal,result:outcome}]).some(segment=>segment.result.success&&segment.proposal.effects.some(e=>['repair','fit-repair','assist-repair'].includes(e.kind)&&e.target==='stores-door')&&segment.before.things.find(t=>t.id==='stores-door')?.tags.includes('broken')&&!segment.result.world.things.find(t=>t.id==='stores-door')?.tags.includes('broken'));
  if(!repaired)return null;
  const kevin=after.things.find(t=>t.id==='kevin'&&t.room===after.room),hammer=after.things.find(t=>t.id==='hammer');
  if(!kevin||!characterCapabilities(after,'kevin').canSpeak||!hammer||hammer.room!=='party'||!['player','milo'].includes(hammer.place)||hammer.tags.some(tag=>tag==='broken'||tag==='burning')||itemOwner(after,hammer.id)!=='kevin')return null;
  const debt=after.living?.debts.find(d=>d.person==='kevin'&&d.item===hammer.id&&d.condition==='return-item'&&d.status==='active');
  if(!debt)return null;
  const id=`ramp-choice-v1:${after.runId}:${after.turn}:${debt.id}`;
  if(options.seen.includes(id))return null;
  const goal=openingSavedGoal(after),milo=after.things.find(t=>t.id==='milo');
  const canReflectGoal=!!goal&&!!milo&&!after.miloHome&&miloIsPresent(after)&&characterCapabilities(after,'milo').canSpeak;
  return {id,title:'The ramp is ready. What do you take onward?',lines:[
    `Kevin's ramp is repaired. ${hammer.place==='milo'?'Milo carries':'You carry'} his hammer, and your promise to return it is still active.`,
    'Return it now, ask Kevin to let you keep it, or carry it onward with the return still owed. The way ahead is open.',
  ],...(canReflectGoal?{statedGoal:goal!}:{})};
}
