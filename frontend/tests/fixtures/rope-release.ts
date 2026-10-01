import { newLivingSave } from "../../app/living-dungeon/journey/engine";
import { effect as e, proposal as p, loan, rescue } from "./journey";
import { expandedStep } from "./expanded-journey";

export function ropeBoundSave(person = "milo") {
  let save = newLivingSave();
  for (const action of [loan, rescue, p([e({kind:"tag",target:person,tag:"bound",enabled:true,materials:["rope"]})],{risk:"uncertain"})])
    save = expandedStep(save,action);
  return save;
}
export const freePerson = (person = "milo") => p([e({kind:"tag",target:person,tag:"bound",enabled:false})],{
  understanding:`Untie ${person === "milo" ? "Milo" : "Gary"} and recover the rope.`,
  assumption:"The knot can be undone with free hands."
});
