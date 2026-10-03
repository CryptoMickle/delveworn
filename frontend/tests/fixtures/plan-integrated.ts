import assert from 'node:assert/strict';
import {checkProposal,resolve,restoreSave,travelProposal,type Proposal,type Save} from '../../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../../app/living-dungeon/journey/interaction-staging';
import {openingAtStores} from './opening-playthrough';
import {effect as e,proposal as p,open} from './journey';

export type PlanCheckpoint='stores-before-repair'|'stores-repaired'|'archive-closed'|'echo'|'pens-freed'|'lift-ready'|'heart'|'heart-open'|'thud-home'|'finished';
const snapshots=new Map<PlanCheckpoint,Save>();
/** One continuous synthetic marked-v16 journey, no world edits or old-source
 * upgrades. Every request resolves with controlled roll 0 and real staging.
 * Checkpoints are independent copies suitable for browser continuation checks. */
export function planIntegratedSave(checkpoint:PlanCheckpoint='finished'):Save {
  const cached=snapshots.get(checkpoint);if(cached)return structuredClone(cached);
  let save=openingAtStores();save.runId='plan-integrated-v16';
  let current=restoreSave(save)!;
  const world=()=>current;
  const step=(action:Proposal)=>{
    const before=world(),checked=checkProposal(before,action);
    assert.equal(checked.ok,true,`${action.understanding}: ${checked.reason}`);
    const result=resolve(before,action,0);
    assert.equal(result.success,true,JSON.stringify(result.changes));
    const scene=stageRoomTurn(before,action,result).positions;
    save={...save,entries:[...save.entries,{proposal:action,roll:0,scene}]};
    current={...result.world,actors:structuredClone(scene)};
  };
  const go=(room:number)=>step(travelProposal(world(),room));
  const keep=(name:PlanCheckpoint)=>{
    assert.deepEqual(restoreSave(save),current,`The ${name} checkpoint must replay exactly.`);
    snapshots.set(name,structuredClone(save));return name===checkpoint;
  };
  const gift=(person:string,item:string)=>p([e({kind:'agreement',target:person,name:'gift',materials:[item]})],{risk:'uncertain'});
  if(keep('stores-before-repair'))return structuredClone(save);
  step(p([e({kind:'promise',target:'kevin',name:'return-item',materials:['hammer'],text:'I will return your hammer after repairing the ramp.'}),e({kind:'move',target:'hammer',place:'player'})],{risk:'uncertain'}));
  step(p([e({kind:'assist-repair',target:'stores-door',materials:['stores-boards','hammer']})],{understanding:'Milo holds the boards while I repair the ramp with Kevin’s hammer.'}));
  step(p([e({kind:'move',target:'hammer',place:'kevin'})]));
  step(gift('kevin','hammer'));
  if(keep('stores-repaired'))return structuredClone(save);
  go(2);
  step(p([e({kind:'help',target:'milo',name:'alongside',place:'player'}),e({kind:'tag',target:'conduit',tag:'open',enabled:false})],{understanding:'Close the report conduit, keeping Milo beside me.'}));
  if(keep('archive-closed'))return structuredClone(save);
  step(p([e({kind:'agreement',target:'witness',name:'gate-toll',materials:['cheese','archive-door']})],{risk:'uncertain',understanding:'Offer my cheese for the Witness opening the archive gate.'}));
  go(3);
  if(keep('echo'))return structuredClone(save);
  step(p([e({kind:'agreement',target:'echo',name:'gate-toll',materials:['hammer','echo-door']})],{risk:'uncertain',understanding:'Offer my own hammer for Echo opening the gate.'}));
  go(7);
  step(p([e({kind:'move',target:'pens-bar',place:'player'})]));
  step(p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})]));
  step(p([e({kind:'tag',target:'thud',tag:'friendly',enabled:true})],{risk:'uncertain'}));
  step(gift('thud','pens-harness'));
  if(keep('pens-freed'))return structuredClone(save);
  step(open('pens-exit'));go(8);
  step(p([e({kind:'fit-repair',target:'lift-winch',materials:['pens-harness']})]));
  step(open('lift-exit'));
  if(keep('lift-ready'))return structuredClone(save);
  go(10);
  step(gift('overseer','control-seal'));
  step(p([e({kind:'operate',target:'office-exit',name:'overseer',tag:'open',enabled:true})],{risk:'uncertain'}));
  go(11);
  if(keep('heart'))return structuredClone(save);
  step(open('heart-manifold'));
  step(p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]));
  if(keep('heart-open'))return structuredClone(save);
  go(10);go(8);go(7);
  step(p([e({kind:'help',target:'thud',name:'home',place:'player'})],{understanding:'Invite free Thud to leave through the actual emergency route.'}));
  if(keep('thud-home'))return structuredClone(save);
  go(4);
  keep('finished');return structuredClone(save);
}
