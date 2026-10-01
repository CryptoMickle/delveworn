import { restoreSave, travelProposal, type Save } from "../../app/living-dungeon/journey/engine";
import { chosenReleaseSave, releaseWith } from "./chosen-release";
import { expandedStep } from "./expanded-journey";
import { effect as e, proposal as p } from "./journey";

let cached: Save | undefined;
export function chosenRepairSave(): Save {
  if (cached) return structuredClone(cached);
  let save=chosenReleaseSave();
  const tool=restoreSave(save)!.things.find(t=>t.name==="Crooked lever")!.id;
  const step=(action:ReturnType<typeof p>)=>{save=expandedStep(save,action);};
  step(p([e({kind:"move",target:tool,place:"player"})]));
  step(releaseWith("key"));
  step(p([e({kind:"move",target:"key",place:"gary"}),e({kind:"tag",target:"door",tag:"open",enabled:true})]));
  step(travelProposal(restoreSave(save)!,1));
  step(p([e({kind:"move",target:"hammer",place:"player"}),e({kind:"move",target:tool,place:"table"})]));
  cached=structuredClone(save);return save;
}
export const fitRepair = (target:string,part:string,tool?:string) => p([e({kind:"fit-repair",target,materials:[part,...(tool?[tool]:[])]})],{
  understanding:"Repair the damaged machine with the chosen part and tool.",assumption:"Keep the tool; the repair part stays fitted.",reason:"Use real, available materials.",
});
