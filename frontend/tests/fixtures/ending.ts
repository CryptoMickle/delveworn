import { restoreSave, travelProposal, type Proposal } from "../../app/living-dungeon/journey/engine";
import { newExpandedSave } from "../../app/living-dungeon/journey/side-trip";
import { expandedStep, expandedSave } from "./expanded-journey";
import { effect as e, proposal as p } from "./journey";
export type EndingPath = "social" | "creative" | "combat";
export function endingSave(path: EndingPath) {
  if (path !== "combat") return expandedSave("won", path === "creative");
  let save = newExpandedSave();
  const apply = (action: Proposal) => save = expandedStep(save, action);
  const go = (n: number) => apply(travelProposal(restoreSave(save)!, n));
  const strike = (id: string) => apply(p([e({kind:"strike",target:id})],{risk:"bold"}));
  const open = (id: string) => apply(p([e({kind:"tag",target:id,tag:"open",enabled:true})]));
  strike("gary"); strike("gary");
  apply(p([e({kind:"move",target:"key",place:"player"}),e({kind:"tag",target:"milo",tag:"bound",enabled:false}),e({kind:"tag",target:"door",tag:"open",enabled:true})]));
  go(1);
  apply(p([e({kind:"rest",target:"kevin"}),e({kind:"move",target:"hammer",place:"player"}),e({kind:"repair",target:"stores-door",materials:["stores-boards"]})]));
  go(2); strike("witness"); strike("witness"); open("archive-door"); go(3);
  apply(p([e({kind:"disarm",target:"echo"})],{risk:"uncertain"}));
  for(let n=0;n<4;n++)strike("echo");
  open("echo-door"); go(4); return save;
}
