import { newLivingSave, restoreSave } from "../../app/living-dungeon/journey/engine";
import { expandedStep } from "./expanded-journey";
import { effect as e, proposal as p, loan } from "./journey";

export function chosenReleaseSave() {
  let save = expandedStep(newLivingSave(), loan);
  save = expandedStep(save, p([e({kind:"craft",materials:["planks","bell"],name:"Crooked lever",text:"A lever assembled from the loose wood and metal bell.",traits:["wooden","metal","tool","portable"],place:"table"})]));
  return save;
}
export const chosenLever = () => restoreSave(chosenReleaseSave())!.things.find(t => t.name === "Crooked lever")!.id;
export const releaseWith = (id: string) => p([e({kind:"unshackle",target:"milo",materials:[id]})], {
  understanding: id === "key" ? "Unlock Milo's shackle with the Iron key." : "Force Milo's chain with my Crooked lever; leave the Iron key unused.",
  assumption: "Keep the chosen tool after using it.", reason: id === "key" ? "The key fits this lock." : "Forcing the iron chain can fail.", risk: id === "key" ? "safe" : "bold",
});
