import { prepareAlongside } from "./milo-collaboration";
/** New opening-only transaction. Historical move + operate remains a sequence. */
import {PLACES,type Effect,type Place,type Proposal,type World} from './engine';
import {itemOwner} from './item-agreements';
import {characterCapabilities} from './world-rules';
import {opponents} from './combat';
import {validateOperation,applyOperation} from './npc-operation';
import {approachForEffect,type ContactMotion} from './physical-contact';

export const isGateToll=(e:Effect)=>e.kind==='agreement'&&e.name==='gate-toll';
const local=(w:World,id:string)=>w.things.find(t=>t.id===id&&(t.room===w.room||t.room==='party'));
export const tollOperation=(e:Effect):Effect=>({...e,kind:'operate',target:e.materials[1],name:e.target,materials:[],tag:'open',enabled:true,text:''});
const operationProposal=(p:Proposal,e:Effect):Proposal=>({...p,effects:[tollOperation(e)],agreements:[],garyDecision:'none'});

export function validateGateToll(w:World,e:Effect,p:Proposal) {
 if(!w.opening||!isGateToll(e))throw new Error('Payment for a gate action needs the opening journey.');
 if(e.materials.length!==2||e.materials[0]===e.materials[1]||e.text||e.traits.length||p.agreements.length||p.garyDecision!=='none'||p.risk==='safe'
   ||p.effects.filter(isGateToll).length!==1||p.effects.some(x=>!isGateToll(x)&&x.kind!=='say'))
  throw new Error('Negotiate one item for one gate opening with uncertain or bold risk, optionally with dialogue.');
 const item=local(w,e.materials[0]),person=local(w,e.target);
 if(!person||person.id==='player'||!PLACES.includes(person.id as Place)||person.kind!=='person'||!characterCapabilities(w,person.id).canSpeak||!characterCapabilities(w,person.id).canMove||opponents(w).length)
  throw new Error('The person must be here, free to speak and operate the gate. End any fight first.');
 if(!characterCapabilities(w,'player').canMove||!characterCapabilities(w,'player').canSpeak)
  throw new Error('You need free hands and must be able to negotiate and reach the handover.');
 if(!item||item.kind!=='object'||item.place!=='player'||itemOwner(w,item.id)&&itemOwner(w,item.id)!=='player'||!item.tags.includes('portable')||item.tags.some(t=>t==='broken'||t==='burning')
   ||w.attachments.some(a=>a.material===item.id||a.target===item.id)||w.living!.links.some(a=>a.material===item.id||a.target===item.id)
   ||w.helper?.item===item.id&&['working','blocked'].includes(w.helper.status))
  throw new Error('Pay with one intact, loose item that you carry and own. Obtain or detach it first.');
 if(w.living!.debts.some(d=>d.status==='active'&&d.item===item.id)||item.id==='key'&&w.agreements.some(d=>d.status==='active'&&d.condition==='return-key'))
  throw new Error('An item still promised to someone cannot be used as a toll.');
 validateOperation(w,tollOperation(e),operationProposal(p,e));
 return {item,person};
}

/** Runs on the engine's success clone. Both routes and all prerequisites are
 * checked before any committed result; a refused exchange does none of this. */
export function applyGateToll(w:World,e:Effect,p:Proposal,changes:string[],motions:ContactMotion[]) {
 const {item,person}=validateGateToll(w,e,p),operation=tollOperation(e);
 // Meet at the actual mechanism. Payment never crosses the room remotely.
 if(w.company?.beforeInteraction) {
  applyOperation(w,operation,operationProposal(p,e),changes,motions,()=>{
   approachForEffect(w,'player',person.id,'contact',motions);
   prepareAlongside(w,e,motions);
  });
 } else {
  applyOperation(w,operation,operationProposal(p,e),changes,motions);
  approachForEffect(w,'player',person.id,'contact',motions);
 }
 const prior=w.living!.gifts?.[item.id];
 w.living!.gifts??={};
 w.living!.gifts[item.id]={from:'player',to:person.id,turn:w.turn+1,previousLoans:[...new Set([...(prior?.previousLoans??[]),...w.living!.debts.filter(d=>d.item===item.id&&d.condition==='return-item').map(d=>d.id)])],gateService:operation.target};
 item.place=person.id as Place;item.room=w.room;delete item.position;
 changes.push(`You pay ${item.name} to ${person.name} for opening ${local(w,operation.target)!.name}. ${person.name} now owns it.`);
}

export const GATE_TOLL_INSTRUCTIONS=`
Opening journeys support a conditional item-for-gate transaction: agreement(target:the actual present NPC,name:'gate-toll',materials:[one owned payment item,currentRoom.door],text:'',traits:[]), uncertain/bold risk. This is ONE negotiated exchange and ONE roll: only on success does that NPC open the actual local gate and receive both possession and ownership of the payment. On refusal the player keeps it and the gate stays as it was. Do not split a toll into move(payment,NPC) followed by operate; do not assume the player gives it away even if passage is refused. The player must carry and own an intact loose portable item, with no active item promise or reserved use; borrowed tools, attached/burning items and absent/incapable/unreachable people are invalid. The engine checks both people reaching the handover at the actual gate, and the gate's normal prerequisites. This gives no friendship, key permission or general future passage. Optional following say effects share that exchange; describe only its actual scope. If the player explicitly asks to leave, final travel may follow as its own step. Once a paid opening succeeds, a later blocked departure does not refund it. Plain questions, hypothetical offers and counteroffers remain dialogue; an unconditional gift is not a toll. Preserve every other requested clause and the actual chosen payment.
`;
