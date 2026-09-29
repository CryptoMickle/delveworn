import assert from 'node:assert/strict';
import {restoreSave,echoKnowledge,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {craftSave,buildScreen} from './craft-sequence';
import {placementStep} from './object-placement';
import {expandedStep} from './expanded-journey';
import {effect as e,proposal as p,wait,open} from './journey';
import {reportFire} from './report-delivery';
export const reopenConduit=p([e({kind:'tag',target:'conduit',tag:'open',enabled:true})]);
export function screenReportSave(){
 let save=craftSave(2);save=placementStep(save,p([buildScreen('witness').effects[0]]));
 const w=restoreSave(save)!;assert.deepEqual(echoKnowledge(w),[]);assert.ok(w.reports.some(r=>r.kind==='construction'&&r.status==='pending'));return save;
}
export function reachSelectivelyInformedEcho(stopped:Save){
 let save=JSON.parse(JSON.stringify(stopped)) as Save;
 assert.ok(restoreSave(save)!.reports.some(r=>r.kind==='construction'&&r.status==='stopped'));
 save=expandedStep(save,reopenConduit);save=expandedStep(save,reportFire);
 for(let i=0;i<16&&!echoKnowledge(restoreSave(save)!).includes('fire');i++)save=expandedStep(save,wait);
 assert.deepEqual(echoKnowledge(restoreSave(save)!),['fire']);
 assert.ok(restoreSave(save)!.reports.some(r=>r.kind==='construction'&&r.status==='stopped'));
 save=expandedStep(save,open('archive-door'));save=expandedStep(save,travelProposal(restoreSave(save)!,3));
 assert.deepEqual(echoKnowledge(restoreSave(save)!),['fire']);return save;
}
