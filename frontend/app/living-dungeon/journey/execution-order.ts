import type { Proposal, World } from './engine';
import { departureParts } from './departure';
import { isGateToll } from './gate-toll';
import { operationSequence } from './npc-operation';
import { isSwordCustodyEffect } from './sword-custody';

/** Shared ordering only: no validation, world edits, risk changes or execution. */
export function livingSequenceOrder(world:World,proposal:Proposal){
 const sequencedOperation=operationSequence(world,proposal);
 const preserve=sequencedOperation||proposal.effects.some(e=>isGateToll(e)||isSwordCustodyEffect(e)||e.kind==='help'&&e.name==='home');
 return {sequencedOperation,ordered:preserve?proposal.effects:[...proposal.effects.filter(e=>e.kind!=='say'),...proposal.effects.filter(e=>e.kind==='say')]};
}
export const atomicSequence=(proposal:Proposal,sequencedOperation:boolean)=>!sequencedOperation&&proposal.effects.some(e=>['strike','disarm','defend','retreat','throw','rearm','operate'].includes(e.kind));

/** The engine resolves departure preparation first, then its final travel.
 * Atomic exchanges keep their submitted order. This projection is for fresh
 * diagnostic records; historical journal projections remain unchanged. */
export function diagnosticExecutionOrder(world:World,proposal:Proposal):Proposal['effects']{
 if(!world.living)return proposal.effects;
 const departure=departureParts(world,proposal);
 if(departure)return [...diagnosticExecutionOrder(world,departure.preparation),...departure.travel.effects];
 const {ordered,sequencedOperation}=livingSequenceOrder(world,proposal);
 return atomicSequence(proposal,sequencedOperation)?proposal.effects:ordered;
}
