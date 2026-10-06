import {checkProposal,departureProposal,travelProposal,resolve,type World} from "./engine";
import {exitBlockerMessage} from './exit-guidance';
import {discoveryReturnProposal} from './discovery-rules';
import {journeyLost} from "./combat";
import {roomConnections} from "./side-trip";

/** Read-only presentation of the same checked travel used by execution. Do not
 * infer a breach from possession alone: returned and released promises differ. */
export function travelFeedback(world: World, destination: number) {
  const proposal=departureProposal(world,destination),checked = checkProposal(world, proposal);
  const preparation=destination===0?discoveryReturnProposal(world):null;
  const recoveryProposal=preparation?{...preparation,effects:[...preparation.effects,...travelProposal(world,destination).effects]}:null;
  const recoveryCheck=recoveryProposal&&checkProposal(world,recoveryProposal);
  const preview=recoveryProposal&&recoveryCheck?.ok?resolve(world,recoveryProposal,0):null;
  const checks=preview?.segments?.flatMap(segment=>segment.result.check?[{effect:segment.proposal.effects[0],check:segment.result.check}]:[])??[];
  // The engine records one draw and shifts it by 37 per preparation step.
  // Count the same draws against the actual per-step thresholds, rather than
  // claiming that the first threshold is the chance of the whole plan.
  const completionChance=checks.length>1?Array.from({length:100},(_,roll)=>roll).filter(roll=>checks.every(({check},index)=>(roll===0?0:roll===99?99:(roll+index*37)%100)<check.threshold)).length:recoveryCheck?.chance??0;
  const detail=checks.map(({effect,check})=>`${effect.target==='safari-river'?'River crossing':'Climb upstairs'}: ${check.risk==='safe'?'safe':`${check.threshold}% chance`}.`).join(' ')+` ${checks.length+1} turns if completed. Later steps stop if an earlier step fails.`;
  return {
    recovery:!checked.ok&&recoveryProposal&&recoveryCheck?.ok?{proposal:recoveryProposal,chance:completionChance,label:preparation!.understanding.replace(/\.$/,''),turns:checks.length+1,detail}:null,
    opensDoor:checked.ok&&proposal.effects.some(e=>e.kind==="tag"&&e.tag==="open"),
    blocked: checked.ok ? "" : exitBlockerMessage(world,destination,checked.reason),
    brokenPromises: checked.ok ? checked.changes.filter(line => line.startsWith("Promise broken: ")).map(line => line.slice("Promise broken: ".length)) : [],
  };
}

/** A shortcut exists only when the current world really has an emergency route.
 * Keep the normal departure checks and promise consequences on this path too. */
export function emergencyExitFeedback(world: World) {
  if (world.won || journeyLost(world) || !roomConnections(world).some(route => route.destination === 4 && route.door === null)) return null;
  return travelFeedback(world, 4);
}
