import {checkProposal,travelProposal,type World} from "./engine";

/** Read-only presentation of the same checked travel used by execution. Do not
 * infer a breach from possession alone: returned and released promises differ. */
export function travelFeedback(world: World, destination: number) {
  const checked = checkProposal(world, travelProposal(world, destination));
  return {
    blocked: checked.ok ? "" : checked.reason,
    brokenPromises: checked.ok ? checked.changes.filter(line => line.startsWith("Promise broken: ")).map(line => line.slice("Promise broken: ".length)) : [],
  };
}
