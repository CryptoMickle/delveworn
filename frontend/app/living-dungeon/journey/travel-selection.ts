import { checkProposal, departureProposal, type Proposal, type World } from "./engine";

import {exitBlockerMessage} from './exit-guidance';

export type TravelSelection =
  | { ok: true; proposal: Proposal }
  | { ok: false; reason: string };

/** Preflight a navigation shortcut before changing panels or interrupting a draft.
 * A blocked route is information, not a submitted idea or a risky attempt. */
export function travelSelection(world: World, destination: number): TravelSelection {
  const proposal = departureProposal(world, destination);
  const checked = checkProposal(world, proposal);
  return checked.ok ? { ok: true, proposal } : { ok: false, reason: exitBlockerMessage(world,destination,checked.reason) };
}
