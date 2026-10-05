import {checkProposal,departureProposal,travelProposal,type World} from "./engine";
import {exitBlockerMessage} from './exit-guidance';
import {discoveryReturnProposal} from './discovery-rules';
import {journeyLost} from "./combat";
import {roomConnections} from "./side-trip";

/** Read-only presentation of the same checked travel used by execution. Do not
 * infer a breach from possession alone: returned and released promises differ. */
export function travelFeedback(world: World, destination: number) {
  const proposal=departureProposal(world,destination),checked = checkProposal(world, proposal);
  const climb=destination===0?discoveryReturnProposal(world):null;
  const recoveryProposal=climb?{...climb,understanding:'Risk the short climb, then return to the Watch Room.',effects:[...climb.effects,...travelProposal(world,destination).effects]}:null;
  const recoveryCheck=recoveryProposal&&checkProposal(world,recoveryProposal);
  return {
    recovery:!checked.ok&&recoveryProposal&&recoveryCheck?.ok?{proposal:recoveryProposal,chance:recoveryCheck.chance}:null,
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
