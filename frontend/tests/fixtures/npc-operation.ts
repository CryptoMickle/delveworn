import { effect, proposal } from "./journey";
export { rearmSave as operatorSave } from "./rearm";
export const garyOpensGate=proposal([
  effect({kind:"operate",target:"door",name:"gary",tag:"open",enabled:true}),
  effect({kind:"say",target:"gary",text:"I've opened the gate. You can go through."}),
],{understanding:"Ask Gary to open the exit gate.",assumption:"Gary is willing to help.",reason:"Gary walks to the gate and opens it."});
