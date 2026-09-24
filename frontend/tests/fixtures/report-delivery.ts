import {restoreSave,type Save} from "../../app/living-dungeon/journey/engine";
import {holdSave,addHoldStep} from "./milo-hold";
import {effect as e,proposal as p,wait} from "./journey";
export const reportFire=p([e({kind:"tag",target:"archive-boards",tag:"burning",enabled:true})]);
export const closeConduit=p([e({kind:"tag",target:"conduit",tag:"open",enabled:false})]);
export function reportSave(ready=false):Save {
 const save=holdSave(true);addHoldStep(save,reportFire);
 if(ready)for(let i=0;i<12&&restoreSave(save)!.courier!.phase!=="ready";i++)addHoldStep(save,wait);
 return save;
}
