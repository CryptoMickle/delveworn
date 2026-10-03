import type { World } from "./engine";
import {thudHomeContext} from "./heart-personal";
import { agreementRules, kevinThankYouOffer, itemOwner } from "./item-agreements";
import {chapterItemLocation,chapterItemOwnership} from './chapter-description';

export type NpcMotive = { wants: string; evidence: string[]; offer: "thanks-gift" | null };
function localItemEvidence(w:World,id:string,label:string):string {
  const item=w.things.find(t=>t.id===id);
  // Tilly's journal may locate a remote part; the former holder did not see its use.
  return item && item.room!==w.room && item.room!=='party'
    ? `${label} is not here. This person has not witnessed its use elsewhere.`
    : chapterItemLocation(w,id,label);
}
/** Present people only; their own agreements and observable work, not global trust. */
export function npcMotive(w: World, id: string): NpcMotive | null {
  if (!agreementRules(w) || !w.things.some(t => t.id === id && t.room === w.room) || !["gary", "kevin", "witness", "thud", "overseer", "echo"].includes(id)) return null;
  const debts = w.living!.debts.filter(d => d.person === id);
  const evidence: string[] = [];
  if (debts.some(d => d.status === "broken") || id === "gary" && w.agreements.some(d => d.status === "broken")) evidence.push("A promise to this person was broken. Later favours do not erase it.");
  if (debts.some(d => d.status === "kept") || id === "gary" && w.agreements.some(d => d.status === "kept")) evidence.push("You have kept a promise to this person.");
  if (id === "gary") {
    evidence.push(w.garyPermission ? "Gary granted passage under your agreement." : "Gary has not granted passage.");
    return {wants:"Keep control of his post and have borrowed belongings returned.",evidence,offer:null};
  }
  if (id === "kevin") {
    const ramp = w.things.find(t => t.id === "stores-door"), gift = w.living!.gifts?.hammer;
    if (gift?.reason === "ramp-and-return") evidence.push("He gave you his spare hammer to thank you for the supported ramp and your kept return promise.");
    else if (gift && itemOwner(w,"hammer") === "player") evidence.push(gift.exchangedFor ? "You acquired his hammer in a trade. Any separate later promises still apply." : "He already gave you his spare hammer. The gift remains yours; any separate later promises still apply.");
    else if (kevinThankYouOffer(w)) evidence.push("The ramp is supported and you returned his hammer as promised. He offers the spare hammer as a thank-you, yours to keep.");
    else if (ramp?.tags.includes("broken")) evidence.push("His loading ramp is still broken. Spare boards and a metal tool can repair it; a rope climb is another way through.");
    else evidence.push(`${ramp?.tags.includes("open") ? "The route through his stores is open." : "The onward gate is closed."} Returning borrowed equipment honours your agreement; it does not give you ownership.`);
    return {wants:"Usable equipment, a working loading ramp and borrowed tools returned.",evidence,offer:kevinThankYouOffer(w)?"thanks-gift":null};
  }
  if(id==='echo'){
    if(!w.opening)return null;
    const echo=w.things.find(t=>t.id==='echo')!,gate=w.things.find(t=>t.id==='echo-door');
    const reports=w.reports.filter(r=>r.status==='sent');
    evidence.push(reports.length?`The Witness actually delivered reports about ${[...new Set(reports.map(r=>r.kind))].join(', ')}. This is evidence Echo received, not a complete account of your journey.`:'No report reached Echo. He has no reported account of your earlier actions.');
    evidence.push(gate?.tags.includes('open')?'The final gate is already open. There is no unfinished opening to sell or demand payment for.':'His final gate is closed. A concrete offer can be negotiated; dialogue alone does not open it.');
    const payments=Object.entries(w.living!.gifts??{}).filter(([,deed])=>deed.to==='echo'&&deed.gateService==='echo-door');
    for(const [item] of payments)evidence.push(`You already paid ${w.things.find(t=>t.id===item)?.name??item} for an actual opening. That service was completed; closing the gate later does not undo the payment.`);
    if(echo.tags.includes('friendly'))evidence.push('He is cooperating. This does not transfer ownership of his belongings.');
    if(echo.tags.includes('bound')||(w.combat?.health.echo??24)<=0||w.combat?.surrendered.includes('echo'))evidence.push('He is restrained, defeated or has yielded; do not describe an active negotiation from a position of force.');
    evidence.push('His interest is control of this threshold, not punishing every earlier choice. He can accept a useful tool, a credible agreement or another concrete reason; none is a mandatory password or fixed price.');
    return {wants:'Keep authority over the threshold and obtain something useful from an agreement to let strangers through.',evidence,offer:null};
  }
  if(id==='overseer'){
    evidence.push(chapterItemOwnership(w,'control-seal','The control seal'));
    evidence.push(localItemEvidence(w,'control-seal','The control seal'));
    evidence.push('He has no delivery path for reports sent to Echo. He knows only events here and what is actually told or brought to him.');
    return {wants:'Keep the machinery controlled and receive a real negotiated reason to share authority.',evidence,offer:null};
  }
  if(id==='thud'){
    const thud=w.things.find(t=>t.id==='thud')!;
    evidence.push(thud.tags.includes('bound')?'He is bound.':'He is free of restraints.');
    evidence.push(thud.tags.includes('friendly')?'He trusts the party.':'He has not offered his trust.');
    const departure=thudHomeContext(w);
    if(departure){evidence.push('He wants an actual way to the surface, not another job hauling for someone else. Releasing his clasp is not the same as getting him home.');evidence.push(departure.canGoHome?`The party has checked a usable route: ${departure.passage}. He can choose to leave when invited; his belongings remain his.${departure.route==='lift'?' Thud has not observed changes at the lift from here.':''}`:departure.reason!);}
    evidence.push(localItemEvidence(w,'pens-harness','The hauling harness'));
    evidence.push(chapterItemOwnership(w,'pens-harness','The hauling harness'));
    return {wants:thud.tags.includes('bound')?'Freedom from his restraints and the right to decide for himself.':'To remain free and decide for himself who to trust.',evidence:evidence.filter(Boolean),offer:null};
  }
  const sent = w.reports.filter(r => r.status === "sent").length, pending = w.reports.filter(r => r.status === "pending").length;
  if (pending) evidence.push(`${pending === 1 ? "One report is" : `${pending} reports are`} still pending. Echo has not received ${pending === 1 ? "it" : "them"}.`);
  if (sent) evidence.push(`Echo has received ${sent === 1 ? "one report" : `${sent} reports`}. Delivered reports cannot be recalled.`);
  evidence.push(w.things.find(t => t.id === "witness")!.tags.includes("friendly") ? "The Witness is cooperating and stops sending new reports." : "Only actions the Witness observes can become reports. A conversation alone grants no passage.");
  return {wants:"Keep an accurate record of what they witness and control passage through the archive.",evidence,offer:null};
}
export function npcMotives(w: World) {
  return Object.fromEntries(["gary", "kevin", "witness", "thud", "overseer", "echo"].flatMap(id => {const motive=npcMotive(w,id);return motive?[[id,motive]]:[];}));
}
export const NPC_MOTIVE_INSTRUCTIONS = `
world.npcMotives gives present NPCs' motives and factual evidence. Use these to make replies specific to that person, not a generic helpful narrator. They know their own agreements and what they can observe locally, not Tilly's private notes or unseen events elsewhere. Distinguish a wish, an offer and an already completed favour. No one grants a gift, passage or forgiveness just by saying so. Motives are optional opportunities, not mandatory quests: creative alternatives and ordinary gift negotiations remain available.
When world.npcMotives.echo exists, give Echo a specific local reason for his answer, consistent with the actual offer, his threshold and the evidence he received. He may bargain or agree without a prescribed item or mandatory extra task. Do not demand payment for an already open gate, invent a promise or treat stopped/pending reports as knowledge. His motive adds no mechanical condition or new fee.
Kevin's standing thank-you offer is available ONLY when world.npcMotives.kevin.offer is 'thanks-gift'. The supported ramp and returned hammer matter to him. If the player accepts that offer, use ONE effect: agreement(target:'kevin', name:'thanks-gift', materials:['hammer'], text:'') with safe risk and no other effects or agreements. The engine checks the offer again, moves you to the handover, records ownership and explains why he gives it. Do not roll a new refusal or add a say/move/promise. A question about the offer is not acceptance: answer with say (speaking to Kevin) or reflect (asking Tilly), without giving anything. If no standing offer exists, a normal new gift request is agreement(name:'gift') with uncertain/bold risk; do not invent completed work or promises to qualify. The thank-you deed, once recorded, remains a real gift even if the ramp is damaged later.
`;
