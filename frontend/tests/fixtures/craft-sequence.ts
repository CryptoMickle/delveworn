import {newLivingSave,restoreSave,travelProposal,walkingSave} from '../../app/living-dungeon/journey/engine';
import {placementStep} from './object-placement';
import {effect as e,proposal as p,loan,rescue} from './journey';
export function craftSave(room=0) {
 let save=newLivingSave();for(const plan of [loan,rescue])save=placementStep(save,plan);
 if(room>0) save=placementStep(save,p(['planks','cloth','bell','rope'].map(target=>e({kind:'move',target,place:'player'}))));
 for(let n=1;n<=room;n++) {
  if(n===2){save=placementStep(save,p([e({kind:'move',target:'hammer',place:'player'}),e({kind:'repair',target:'stores-door',materials:['stores-boards']})]));}
  save=placementStep(save,travelProposal(restoreSave(save)!,n));
 }
 return walkingSave(save,{left:18,top:80});
}
export const buildScreen=(watcher='gary')=>p([
 e({kind:'craft',target:'',materials:['planks','cloth'],name:'Cloth screen',text:'A wooden screen covered with cloth.',traits:['wooden','cloth','portable','barrier'],place:'player'}),
 e({kind:'place',target:'$craft:1',name:'between',materials:['player',watcher]})
],{understanding:`Build a screen and put it between me and ${watcher}.`});
export const buildLure=(door='door')=>p([
 e({kind:'craft',target:'',materials:['bell','rope'],name:'Bell lure',text:'A bell with a pull cord.',traits:['metal','flexible','portable'],place:'player'}),
 e({kind:'place',target:'$craft:1',name:'near',materials:[door]}),
 e({kind:'trigger',target:'$craft:1'})
],{understanding:'Make a bell lure, place it beside the door and ring it.',risk:'uncertain'});
