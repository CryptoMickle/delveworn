import assert from 'node:assert/strict';
import {restoreSave,walkingSave,resolve,type Save,type Proposal,type Entry} from '../../app/living-dungeon/journey/engine';
import {newOpeningSave} from '../../app/living-dungeon/journey/side-trip';
import {stageRoomTurn} from '../../app/living-dungeon/journey/interaction-staging';
import {effect as e,proposal as p,wait} from './journey';
import captured from './social-passage-live.json';
const cache=new Map<string,Save>();
/** Journal-only setup: replay the captured opening under an explicit fresh
 * marker, then actually open the conduit, light boards and deliver/stop it. */
export function echoReserveSave(mode:'delivered'|'stopped'|'none'='delivered'):Save {
 const cached=cache.get(mode);if(cached)return structuredClone(cached);
 let save:Save={...newOpeningSave(),runId:`echo-reserve-${mode}`,entries:structuredClone(captured[0].request.save.entries) as unknown as Entry[]};
 let world=restoreSave(save)!;
 const act=(proposal:Proposal)=>{const result=resolve(world,proposal,0);assert.ok(result.success,result.changes.join(' '));const scene=stageRoomTurn(world,proposal,result).positions;save.entries.push({proposal,roll:0,scene});world={...result.world,actors:scene};};
 if(mode!=='none') {
  act(p([e({kind:'tag',target:'conduit',tag:'open',enabled:true})]));
  act(p([e({kind:'tag',target:'archive-boards',tag:'burning',enabled:true})]));
  save=walkingSave(save,{left:8,top:85});world=restoreSave(save)!;
  if(mode==='stopped')act(p([e({kind:'tag',target:'conduit',tag:'open',enabled:false})]));
  else for(let i=0;i<16&&!world.reports.some(r=>r.kind==='fire'&&r.status==='sent');i++)act(wait);
  assert.ok(world.reports.some(r=>r.kind==='fire'&&r.status===(mode==='delivered'?'sent':'stopped')));
 }
 act(p([e({kind:'operate',target:'archive-door',name:'witness',tag:'open',enabled:true})],{risk:'uncertain'}));
 assert.equal(world.room,2);assert.ok(world.things.find(t=>t.id==='archive-door')!.tags.includes('open'));
 assert.deepEqual(restoreSave(save),world);
 cache.set(mode,structuredClone(save));return save;
}
