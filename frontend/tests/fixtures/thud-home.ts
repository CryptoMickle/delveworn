import { restoreSave, travelProposal, type Save } from "../../app/living-dungeon/journey/engine";
import { heartSave } from "./heart-journey";
import { heartEscapeSave } from "./heart-escape";
import { expandedStep } from "./expanded-journey";
import { effect, proposal } from "./journey";

export const sendThudHome = proposal([effect({ kind:"help", target:"thud", name:"home", place:"player" })], { understanding:"Invite Thud to take the real way home." });
const cached = new Map<string,Save>();
/** Checked historical prefix plus new invitation; no user save or fabricated world. */
export function thudHomeSave(route:"emergency"|"lift"="emergency"):Save {
  if(cached.has(route)) return structuredClone(cached.get(route)!);
  let save=route==="emergency"?heartEscapeSave():heartSave(8);
  if(restoreSave(save)!.room!==8) save=expandedStep(save,travelProposal(restoreSave(save)!,8));
  save=expandedStep(save,travelProposal(restoreSave(save)!,7));
  cached.set(route,structuredClone(save));
  return save;
}
