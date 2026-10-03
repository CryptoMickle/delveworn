/** Canonicalize only fresh, explicit conditional offers. Never import into replay. */
import type {Proposal,World} from './engine';
import {roomDefinition} from './rooms';
import {isGateToll} from './gate-toll';

const clean=(text:string)=>text.toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
export function requestedGateToll(w:World,text:string) {
 if(!w.opening)return undefined;
 // A narrow affirmative form binds the actual chosen person and item. It does
 // not turn a question, an unconditional gift, or somebody else's words into a deal.
 const match=text.trim().match(/^(?:please\s+)?offer\s+(.+?)\s+(?:my|the|this)\s+(.+?)\s+(?:as\s+(?:a\s+)?(?:toll|payment)\s+for|in\s+exchange\s+for)\s+(?:opening|open)\s+(?:the\s+)?(?:(?:surface|exit|final|onward|local)\s+)?(?:gate|door)\b/i);
 if(!match||/[?"“”]|\b(?:if|unless|would|could|should|might|hypothetical|regardless|unconditionally|whether|even if|no matter)\b/i.test(text))return undefined;
 const people=w.things.filter(t=>t.kind==='person'&&t.id!=='player'&&(t.room===w.room||t.room==='party')&&[t.id,t.name].some(name=>clean(name)===clean(match[1].replace(/^the\s+/i,''))));
 const items=w.things.filter(t=>t.kind==='object'&&(t.room===w.room||t.room==='party')&&[t.id,t.name,t.name.split(/\s+/).at(-1)!].some(name=>clean(name)===clean(match[2])));
 if(people.length!==1||items.length!==1)return undefined;
 return {person:people[0].id,item:items[0].id,gate:roomDefinition(w.room).door};
}

export function groundedGateToll(w:World,p:Proposal,text:string):Proposal {
 const requested=requestedGateToll(w,text);
 if(!requested||p.status!=='ready'||p.agreements.length||p.garyDecision!=='none'||p.effects.some(isGateToll))return p;
 const payment=p.effects.filter(e=>e.kind==='move'&&e.target===requested.item&&e.place===requested.person);
 const opening=p.effects.filter(e=>e.kind==='operate'&&e.name===requested.person&&e.target===requested.gate&&e.tag==='open'&&e.enabled);
 if(payment.length!==1||opening.length!==1)return p;
 const pay=payment[0],open=opening[0],first=p.effects.indexOf(pay),last=p.effects.indexOf(open);
 if(first>last||p.effects.slice(first+1,last).some(e=>e.kind!=='say')||p.effects.some(e=>e!==pay&&e!==open&&e.kind!=='say'&&(e.target===requested.item||e.target===requested.gate||e.materials.includes(requested.item))))return p;
 return {...p,risk:p.risk==='safe'?'uncertain':p.risk,
  assumption:'The payment changes hands and ownership only if the named person opens the gate in this exchange.',
  reason:'One negotiated exchange: refusal keeps the payment with you and leaves the gate unchanged. Any requested departure follows separately.',
  effects:p.effects.filter(e=>e!==open).map(e=>e===pay?{...e,kind:'agreement',target:requested.person,name:'gate-toll',materials:[requested.item,requested.gate],place:'table',tag:'quiet',enabled:false,traits:[],text:''}:e)};
}

export function gateTollIssue(w:World,p:Proposal,text:string):string {
 const requested=requestedGateToll(w,text);
 if(!requested||p.status!=='ready'||p.effects.every(e=>e.kind==='say'))return '';
 const tolls=p.effects.filter(isGateToll);
 if(tolls.length!==1||tolls[0].target!==requested.person||tolls[0].materials[0]!==requested.item||tolls[0].materials[1]!==requested.gate)
  return 'Keep the explicitly offered item-for-gate exchange conditional. Use one gate-toll agreement with the chosen person, payment item and local gate; do not pay first and risk refusal afterward. Preserve other requested clauses and any final departure.';
 if(p.effects.some(e=>e.kind==='move'&&e.target===requested.item||e.kind==='operate'&&e.target===requested.gate))
  return 'The gate-toll agreement already includes the payment and named gate opening. Remove duplicate payment/operation effects, preserving dialogue and other requested steps.';
 return '';
}
