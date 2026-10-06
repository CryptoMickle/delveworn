import { EQUIPPED_SWORD } from "./unshackle";
import {reserveOwner} from './echo-reserve';
/** Explicit social effects. Possession and dialogue never become ownership.
 * Only these new actions create deeds; old journals retain their exact state. */
import type { Effect, Proposal, Thing, World } from "./engine";
import { startingThings } from "./rooms";
import { characterCapabilities } from "./world-rules";
import { opponents, journeyLost, subdued } from "./combat";

export type GiftDeed = { from: string; turn: number; previousLoans: string[]; reason?: "ramp-and-return"; to?: string; exchangedFor?: string; gateService?: string };
export const agreementRules = (w: World) => (w.living?.rules ?? 0) >= 9;
const npc = (id: string) => ["gary", "kevin", "witness", "echo", "thud", "overseer", "rune-keeper", "court-king", "court-queen"].includes(id);
const originalOwners = new Map(startingThings().filter(t => t.kind === "object" && (npc(t.place) || t.place === "player")).map(t => [t.id, t.place as string]));
originalOwners.set("stores-boards", "kevin");
originalOwners.set("pens-harness", "thud");
originalOwners.set("control-seal", "overseer");
originalOwners.set("undercroft-hammer", "rune-keeper");
export const itemOwner = (w: World, id: string): string | null => id === EQUIPPED_SWORD ? w.swordCustody?.owner ?? "player" : w.living?.gifts?.[id] ? w.living.gifts[id].to ?? "player" : reserveOwner(w,id) ?? (w.scenario && id === "supply-key" ? "kevin" : originalOwners.get(id)) ?? (id.startsWith("made-") ? "player" : null);
const name = (w: World, id: string) => w.things.find(t => t.id === id)?.name ?? id;
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
/** Only the opening allows a negotiated exchange of owned table stock.
 * Existing held-item trades and every older journal retain their exact path. */
export const looseTradeStock = (w: World, item: Thing, owner: string) => !!w.opening && item.room === w.room && item.place === "table" && itemOwner(w,item.id) === owner;
export const isCustodyReceipt = (e: Effect) => e.kind === "agreement" && ["handover", "return-held"].includes(e.name);
export const isGiftAgreement = (e: Effect) => e.kind === "agreement" && (e.name === "gift" || e.name === "thanks-gift");
/** A standing offer derived from physical state and Kevin's own promises.
 * Notes, dialogue and promises to other people are not evidence of this favour. */
export function kevinThankYouOffer(w: World): boolean {
  const kevin = local(w, "kevin"), hammer = local(w, "hammer"), ramp = local(w, "stores-door"), debts = w.living?.debts ?? [];
  return agreementRules(w) && w.room === 1 && !w.won && !journeyLost(w) && !opponents(w).length
    && !!kevin && characterCapabilities(w, kevin.id).canSpeak && !subdued(w, kevin.id) && !kevin.tags.includes("bound") && kevin.tags.includes("friendly")
    && !!hammer && itemOwner(w, hammer.id) === "kevin" && hammer.place === "kevin" && hammer.tags.includes("portable") && !hammer.tags.some(t => t === "broken" || t === "burning")
    && !w.attachments.some(a => a.material === hammer.id || a.target === hammer.id) && !w.living!.links.some(a => a.material === hammer.id || a.target === hammer.id)
    && debts.some(d => d.person === "kevin" && d.condition === "return-item" && d.item === "hammer" && d.status === "kept")
    && !debts.some(d => d.person === "kevin" && (d.status === "broken" || d.status === "active" && d.condition === "return-item" && d.item === "hammer"))
    && !!ramp && ramp.tags.includes("open") && !ramp.tags.some(t => t === "broken" || t === "burning")
    && w.attachments.some(a => a.target === ramp.id && a.mode === "brace" && w.things.some(t => t.id === a.material && t.room === 1 && t.tags.includes("wooden") && !t.tags.some(tag => tag === "broken" || tag === "burning")));
}
export const thankYouGiftProposal = (): Proposal => ({
  status: "ready", garyDecision: "none", agreements: [], risk: "safe",
  understanding: "Accept Kevin’s spare hammer as a thank-you gift.",
  assumption: "The ramp is supported, and your return promise is kept.",
  reason: "Kevin has already offered. He will hand you the hammer, yours to keep.",
  effects: [{kind:"agreement",target:"kevin",name:"thanks-gift",materials:["hammer"],text:"",tag:"quiet",enabled:false,place:"player",traits:[]}],
});
export function validateItemAgreement(w: World, e: Effect, p: Proposal) {
  if (!agreementRules(w)) throw new Error("This agreement needs a current Living Dungeon journey.");
  const person = local(w, e.target);
  if (!person || !npc(person.id) || !characterCapabilities(w, person.id).canSpeak || person.tags.includes("bound") || opponents(w).length)
    throw new Error("Speak to a free person here who can agree. End the fight first.");
  if (e.name === "thanks-gift") {
    if (e.target !== "kevin" || e.materials.length !== 1 || e.materials[0] !== "hammer" || e.text || !kevinThankYouOffer(w))
      throw new Error("Kevin’s thank-you offer is not available. It needs a supported ramp, his returned hammer and a kept promise to him.");
    if (p.risk !== "safe" || p.effects.length !== 1 || p.agreements.length || p.garyDecision !== "none")
      throw new Error("Accept Kevin’s standing offer on its own, with safe risk. Other requests are separate actions.");
  } else if (p.risk === "safe") throw new Error(`${person.name} can refuse this request. Allow for uncertainty.`);
  if (e.name === "trade") {
    if (local(w,"player")?.tags.includes("bound")) throw new Error("Free your hands before exchanging items.");
    if (e.materials.length !== 2 || e.materials[0] === e.materials[1] || e.text || p.agreements.length || p.garyDecision !== "none")
      throw new Error("Trade one carried item for one item held by its owner, without adding promises.");
    const [offered, wanted] = e.materials.map(id => local(w,id));
    for (const item of [offered,wanted]) if (!item || item.kind !== "object" || !item.tags.includes("portable") || item.tags.some(t=>t === "broken" || t === "burning") || w.attachments.some(a=>a.material===item.id||a.target===item.id) || w.living!.links.some(a=>a.material===item.id||a.target===item.id) || w.helper?.item === item.id && ["working","blocked"].includes(w.helper.status))
      throw new Error("Both trade items must be real, intact and free from other uses.");
    if (offered!.place !== "player" || itemOwner(w,offered!.id) && itemOwner(w,offered!.id) !== "player" || w.living!.debts.some(d=>d.status === "active" && d.item === offered!.id) || offered!.id === "key" && w.agreements.some(d=>d.status === "active" && d.condition === "return-key"))
      throw new Error("Offer an item in your satchel that is yours to trade, with no outstanding item promise.");
    if (itemOwner(w,wanted!.id) !== person.id || wanted!.place !== person.id && !looseTradeStock(w,wanted!,person.id))
      throw new Error("The other item must be held by its owner or be their loose stock on a table here. Arrange that before trading.");
    return;
  }
  if (isCustodyReceipt(e)) {
    const item = local(w, e.materials[0]);
    if (e.materials.length !== 1 || e.text || !item || item.kind !== "object" || !item.tags.includes("portable") || item.tags.some(t => t === "broken" || t === "burning"))
      throw new Error("Ask for one real intact portable item to be handed over.");
    if (e.name === "handover" && (item.place !== person.id || itemOwner(w, item.id) !== person.id))
      throw new Error("The person must hold and own the item before agreeing to hand it over.");
    // A distinct, formerly invalid action leaves every historic handover and
    // its partially completed sequence unchanged. Custody is not ownership.
    if (e.name === "return-held" && (item.place !== person.id || itemOwner(w, item.id) === person.id))
      throw new Error("Choose an item this person holds but does not own. Ask for a handover or gift of their own belongings.");
    if (w.attachments.some(a => a.material === item.id || a.target === item.id) || w.living!.links.some(a => a.material === item.id || a.target === item.id) || w.helper?.item === item.id && ["working", "blocked"].includes(w.helper.status))
      throw new Error("Release that item from its current use before arranging its handover.");
    if (local(w, "player")?.tags.includes("bound")) throw new Error("Free your hands before receiving the item.");
    return;
  }
  if (isGiftAgreement(e)) {
    const item = local(w, e.materials[0]);
    if (e.materials.length !== 1 || e.text || !item || item.kind !== "object" || !item.tags.includes("portable") || item.tags.some(t => t === "broken" || t === "burning"))
      throw new Error("Ask for one real intact portable item as a gift.");
    if (itemOwner(w, item.id) !== person.id) throw new Error(`${person.name} does not own that item and cannot give it away.`);
    if (npc(item.place) && item.place !== person.id) throw new Error("That item is held by someone else. Recover it before arranging its handover.");
    if (w.attachments.some(a => a.material === item.id || a.target === item.id) || w.living!.links.some(a => a.material === item.id || a.target === item.id))
      throw new Error("Release that item from its current use before arranging the gift.");
    return;
  }
  if (e.name === "release") {
    const debt = w.living!.debts.find(d => d.id === e.text && d.person === person.id)
      ?? (person.id === "gary" ? w.agreements.find(d => d.id === e.text) : undefined);
    if (e.materials.length || !debt || debt.status !== "active") throw new Error("Choose one active promise owed to this person. Past breaches cannot be erased.");
    return;
  }
  throw new Error("Choose a handover, a gift, a trade of two real items, or release from one active promise.");
}
export function applyItemAgreement(w: World, e: Effect, p: Proposal, changes: string[]) {
  if (e.kind !== "agreement") return false;
  validateItemAgreement(w, e, p);
  const l = w.living!, person = local(w, e.target)!;
  const release = (d: {status: "active" | "kept" | "broken" | "released"; resolvedAt?: number | null}, description: string) => {
    d.status = "released"; if ("resolvedAt" in d) d.resolvedAt = w.turn + 1;
    changes.push(`${person.name} releases you from this promise: ${description}`);
  };
  if (isCustodyReceipt(e)) {
    const item = local(w, e.materials[0])!;
    item.place = "player"; item.room = "party"; delete item.position;
    if (e.name === "handover") changes.push(`${person.name} hands you ${item.name} with permission. It is in your satchel; it still belongs to ${person.name}.`);
    else {
      const owner = itemOwner(w, item.id);
      changes.push(`${person.name} returns ${item.name} with permission. It is in your satchel; ${owner === "player" ? "it remains yours" : owner ? `it still belongs to ${name(w,owner)}` : "ownership does not change"}.`);
    }
    return true;
  }
  if (e.name === "trade") {
    const [offered,wanted] = e.materials.map(id=>local(w,id)!);
    l.gifts ??= {};
    const previousLoans = (id:string) => [...new Set([...(l.gifts![id]?.previousLoans??[]), ...l.debts.filter(d=>d.person===person.id&&d.condition==="return-item"&&d.item===id).map(d=>d.id), ...(person.id==="gary"&&id==="key"?w.agreements.filter(d=>d.condition==="return-key").map(d=>d.id):[])])];
    const offeredLoans = previousLoans(offered.id), wantedLoans = previousLoans(wanted.id);
    l.gifts[offered.id]={from:"player",to:person.id,turn:w.turn+1,previousLoans:offeredLoans,exchangedFor:wanted.id};
    l.gifts[wanted.id]={from:person.id,to:"player",turn:w.turn+1,previousLoans:wantedLoans,exchangedFor:offered.id};
    offered.place=person.id as typeof offered.place;offered.room=w.room;delete offered.position;
    wanted.place="player";wanted.room="party";delete wanted.position;
    for (const debt of l.debts.filter(d=>d.status==="active"&&d.person===person.id&&d.condition==="return-item"&&d.item===wanted.id)) release(debt,debt.text);
    if(person.id==="gary"&&wanted.id==="key")for(const debt of w.agreements.filter(d=>d.status==="active"&&d.condition==="return-key"))release(debt,"Return Gary’s key before leaving.");
    changes.push(`You trade ${offered.name} for ${person.name}’s ${wanted.name}. ${wanted.name} is yours to keep; ${person.name} now owns ${offered.name}.`);
    return true;
  }
  if (e.name === "release") {
    const debt = l.debts.find(d => d.id === e.text && d.person === person.id);
    if (debt) release(debt, debt.text);
    else { const formal = w.agreements.find(d => d.id === e.text)!; release(formal, formal.condition === "return-key" ? "Return Gary’s key before leaving." : formal.condition === "no-fire" ? "Start no new fires." : "Do not tie Gary up."); }
    changes.push("The obligation ends; ownership and any earlier broken promises stay unchanged.");
  } else {
    const item = local(w, e.materials[0])!;
    const tollLoans=l.gifts?.[item.id]?.gateService?l.gifts[item.id].previousLoans:[];
    l.gifts ??= {}; l.gifts[item.id] = { from: person.id, turn: w.turn + 1, previousLoans: [...tollLoans,...l.debts.filter(d => d.person === person.id && d.condition === "return-item" && d.item === item.id).map(d => d.id), ...(person.id === "gary" && item.id === "key" ? w.agreements.filter(d => d.condition === "return-key").map(d => d.id) : [])] };
    if (e.name === "thanks-gift") l.gifts[item.id].reason = "ramp-and-return";
    for (const debt of l.debts.filter(d => d.status === "active" && d.person === person.id && d.condition === "return-item" && d.item === item.id)) release(debt, debt.text);
    if (person.id === "gary" && item.id === "key") for (const debt of w.agreements.filter(d => d.status === "active" && d.condition === "return-key")) release(debt, "Return Gary’s key before leaving.");
    changes.push(`${person.name} gives you ${item.name}. It is yours to keep.`);
    if (e.name === "thanks-gift") changes.push("A thank-you for the supported ramp and your kept return promise. You do not owe Kevin this hammer back.");
    if (!["player", "milo"].includes(item.place)) { item.place = "player"; item.room = "party"; changes.push(`${item.name} → your satchel.`); }
  }
  return true;
}

export function agreementDescription(w: World, id: string): string {
  if (!w.living) return "";
  const gift = w.living.gifts?.[id];
  const debts = w.living.debts.filter(d => d.item === id && d.status === "active");
  const formal = id === "key" && w.agreements.some(d => d.status === "active" && d.condition === "return-key");
  const owner = itemOwner(w, id);
  return [gift?.gateService ? `Paid to ${name(w,gift.to!)} for opening ${name(w,gift.gateService)}. Belongs to ${name(w,owner!)}.` : gift?.exchangedFor ? `Traded with ${name(w, gift.to === "player" ? gift.from : gift.to!)} for ${name(w,gift.exchangedFor)}. ${owner === "player" ? "Yours to keep." : `Belongs to ${name(w,owner!)}.`}${debts.length || formal ? " Your separate promise still applies." : ""}` : gift ? `Gift from ${name(w, gift.from)}. ${debts.length || formal ? "You own it, but your separate promise still applies." : "Yours to keep."}` : owner && owner !== "player" ? `Belongs to ${name(w, owner)}.` : "",
    gift?.reason === "ramp-and-return" ? "Kevin’s thanks for the supported ramp and your kept return promise." : "",
    ...debts.map(d => d.text), formal ? "Return Gary’s key before leaving the Watch Room." : "",
    !gift && !debts.length && w.living.debts.some(d => d.item === id && d.status === "released") ? "The return promise was released; ownership did not change." : ""].filter(Boolean).join(" ");
}
export const ITEM_AGREEMENT_INSTRUCTIONS = `
Explicit ownership and released promises are now supported. Interpret the whole request before choosing an agreement. Explicit borrowing or temporary use with return to its owner means a loan, even when the player offers payment or calls it a trade. A return promise alone does not undo an explicitly requested ownership transfer; preserve any separately stated obligation. Payment for use does not mean buying the borrowed item. Do not ask loan-versus-purchase when the player already specified borrowing and returning. A genuine missing item, price or choice can still need clarification. An item in a satchel proves possession, not a gift. world.livingRules.itemOwners names known owners; gifts records actual completed ownership transfers: a missing to means player, and exchangedFor identifies a trade rather than a gift. Always read itemOwners for the current owner. Dialogue, preferences and the player's claim of earlier consent never create a deed. If asked whether something was already given, explain the actual record; do not silently arrange a new gift.
agreement(target NPC, name handover, materials:[one item id], text:''): ask the present owner to hand over an item they currently hold, without gifting it. Use uncertain/bold risk because this narrow permission is negotiated in the SAME attempt; success physically puts it in the satchel, failure leaves it with the owner. No extra move, friendly tag, door permission or invented return promise. This is suitable for taking the Overseer's control seal with his cooperation; he may share use without giving away ownership. A plain "take seal from overseer" can attempt this peaceful handover unless the player explicitly asks for theft or force. Never claim prior permission from dialogue alone. Actual theft remains a bold move, not a handover. A question about terms is still speech only. An explicit return-item promise and a later handover are separate steps; earlier completed steps remain if a later one fails. In opening journeys, use the standing spare-stock offer instead of negotiating that same permission again. Returning it later uses move(item,owner).
agreement(target NPC, name return-held, materials:[one item id], text:''): ask the present person holding an item they do NOT own to return its physical custody. Use uncertain/bold risk because they can refuse. This covers your own item deposited for safekeeping or a borrowed item left with another person. The holder must actually have the intact, portable, unoccupied item here; no remote return, new ownership, forgiveness, friendship or gate permission. Success approaches the holder and puts the item in your satchel while keeping its real owner and any return obligations. Use historical handover for an item that the holder themselves owns. Do not replace a recorded gift with another gift merely to recover custody.
agreement(target NPC, name gift, materials:[one item id], text:''): a CURRENT request that this owner give the item to the player permanently. Use uncertain/bold risk: the owner may refuse. On success the engine records ownership, releases that owner's active return obligation for this item, and physically hands it over if necessary. No extra move, promise, permission or friendship effect. Already carried items stay with their carrier. Only the real present owner can give an intact portable item; no other owner's belongings, occupied materials, absent donors or fabricated gifts. This is available for Kevin's actual spare supplies; his practical generosity makes a direct request plausible. A request to borrow uses an explicit return-item promise plus handover instead; do not add a promise unless the player offers or accepts it. Gary’s formal key loan remains available. Returning a loan is still move(item, lender).
agreement(target NPC, name trade, materials:[item offered from your satchel, item currently held by that owner], text:''): negotiate ONE exchange with uncertain/bold risk. On success both items change hands and ownership together, within physical reach; on failure both keep their items. The offered item must be yours or unowned and have no outstanding item promise. Neither item may be occupied, broken or burning. This replaces separate food-giving and key-taking only for a permanent cheese-for-key ownership exchange, not payment for borrowing the key. Do not duplicate this exchange with move effects, friendship, gate permission, new promises or a second gift. These restrictions apply to that permanent trade effect; they do not prohibit a paid loan. A separately requested loan has its own explicit terms. A permanent key trade grants the key itself, not passage, and uses no Gary formal agreements. A question about a possible trade does not execute it.
For a paid key loan that the player actually offers or accepts, Gary’s existing formal return-key agreement plus the explicitly accepted payment move and key move can represent temporary use; keep the key owned by Gary and the real return obligation. Do not use agreement(trade) on the borrowed key, invent extra promises, or free Milo merely because rescuing him is the purpose. Negotiation remains uncertain/bold and can fail before any payment or handover. A question asking whether Gary would accept cheese for borrowing his key is instead ready/safe say(player,question) plus say(gary,concrete terms or refusal), with no agreements, payment, key movement or permission. Do not bounce that intelligible question back to the player or replace it with Tilly’s advice.
agreement(target NPC, name release, materials:[], text:EXACT active debt.id): ask this creditor to release ONE existing promise, uncertain/bold. It ends that obligation without transferring ownership, granting passage, restoring trust or erasing breaches. Never add release for a merely hypothetical question. Broken/kept/released promises cannot be rewritten. A gift cancels only the giver's active return promise for that item, not obligations to other people or no-fire/spare terms. Past kept or broken outcomes remain history. Released promises do not count as kept or broken. A gifted item does not automatically become a loan when moved later. A new explicit return promise is a new obligation.
Put a matching in-character acceptance after the agreement effect, if useful. Do not promise a gift or release with say alone. If this request cannot be accepted, give a concrete refusal or alternative, without a false ownership change. Keep every explanation short and end reason/assumption with a complete sentence within 240 characters.
`;
