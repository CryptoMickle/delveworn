import {checkProposal,departureProposal,type World} from "./engine";
import {journeyLost} from "./combat";
import {roomConnections} from "./side-trip";

/** Read-only presentation of the same checked travel used by execution. Do not
 * infer a breach from possession alone: returned and released promises differ. */
export function travelFeedback(world: World, destination: number) {
  const proposal=departureProposal(world,destination),checked = checkProposal(world, proposal);
  return {
    opensDoor:checked.ok&&proposal.effects.some(e=>e.kind==="tag"&&e.tag==="open"),
    blocked: checked.ok ? "" : checked.reason,
    brokenPromises: checked.ok ? checked.changes.filter(line => line.startsWith("Promise broken: ")).map(line => line.slice("Promise broken: ".length)) : [],
  };
}

/** A shortcut exists only when the current world really has an emergency route.
 * Keep the normal departure checks and promise consequences on this path too. */
export function emergencyExitFeedback(world: World) {
  if (world.won || journeyLost(world) || !roomConnections(world).some(route => route.destination === 4 && route.door === null)) return null;
  return travelFeedback(world, 4);
}
