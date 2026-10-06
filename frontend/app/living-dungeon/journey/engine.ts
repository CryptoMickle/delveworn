import { seedDiscovery, type DiscoveryState } from './discovery-rooms';
import { applyDiscoveryRead, applyDiscoveryEffect, isDiscoveryOperation, validateDiscoveryEffect, prepareDiscoveryTravel, finishDiscoveryTurn, afterDiscoveryFailure, discoveryContext, discoveryJourneyReturnStepRisk } from './discovery-rules';
import { applyNpcUnshackle, isNpcUnshackle, GARY_RELEASE_REFUSAL } from "./npc-unshackle";
import { livingSequenceOrder, atomicSequence } from './execution-order';
import { applySwordCustody, isSwordCustodyEffect, isSwordEscortEffect, finishSwordCustodyTurn, swordPassageConsent, swordCustodyContext, validateSwordEscortTravel, type SwordCustody } from "./sword-custody";
import { seedCampaign, applyCampaignRead, finishCampaignRequest, campaignContext, type CampaignState } from './campaign-rules';
import { applySwordStance, prepareSwordUse } from "./sword-stance";
import { applyThudHome, thudHomeContext, type ThudHome } from "./heart-personal";
import { beginCollaboration, prepareCollaboration, prepareAlongside, repairEffect } from "./milo-collaboration";
import {seedEchoReserve,echoReserveView,echoReserveKnown,restoreEchoPosition,rememberEchoPosition,quenchEchoReserve,type EchoReserve,type ReserveQuench} from './echo-reserve';
import { finishOpeningRequest, seedOpening, openingContext, openingItemPermission, openingTakeRisk, openingGateConsent, validateOpeningAccess, type OpeningState } from './opening-rules';
import { hasLegacyWait, adoptLegacyWait, travelsAlone, miloIsPresent, syncWaitingMilo, waitingMessage, type MiloWaiting } from "./milo-wait";
import { applyMiloHome, miloHomeContext, miloIsHere, type MiloHome } from "./milo-home";
import { characterName } from "../character-identity";
import { operationTag, validateOperation, applyOperation, operationContext, operationSequence } from "./npc-operation";
import { departureParts, validateDepartureReach } from "./departure";
import { advanceBurns, extinguishPerson, landThrow, fireThrow } from "./projectiles";
import { isConstruction } from "./construction";
import { SIDE_SCENARIO, EXPEDITION_SCENARIO, DEEPER_SCENARIO, DEEP_ECHO_STORY, type JourneyScenario, seedSideTrip, seedExpandedJourney, seedDeeperJourney, seedHeartJourney, extendDeeperJourney, deeperJourney, roomConnections, validateHatch, syncHatch } from "./side-trip";
import { HEART_SCENARIO, heartJourney, extendHeartJourney } from './heart-rooms';
import {validateHeartEffect,applyHeartEffect,afterHeartEffect,afterHeartFailure,heartContext} from './heart-rules';
import {chapterDescription,chapterRoomStory} from './chapter-description';
import {chapterStartingIdeas} from './chapter-ideas';
import {currentGoal} from './presentation';
import { npcMotives } from "./npc-motives";
import { hasCraftReferences, validateCraftReferences, bindCraftEffect } from "./craft-results";
import { preparePlacement, applyPlacement, clearHeldPositions, respondToPlacedSound } from "./object-placement";
import { activeCompany, following, applyCompany, interruptCompany, companyRoute, applyCompanyPosition, advanceCompany, checkCompanyTravel, type MiloCompany, type CompanyPosition } from "./milo-company";
import { applyItemAgreement, agreementDescription, itemOwner, isCustodyReceipt } from "./item-agreements";
import { applyHelper, advanceHelper, interruptHelper, activeHelper, activeHold, holdingGate, maintainHold, helperStatus, type MiloTask } from "./milo-help";
import { reportRules, soundResponseRules, prepareCourier, advanceReports, courierCanCloseGate, reportDescription, reportIntroduction, type ReportCourier } from "./report-delivery";
import type { RoomBeat } from "./room-events";
import { contactRules, prepareContact, contactContext, CONTACT_GESTURES, type ContactMotion } from "./physical-contact";
import { materialRules, prepareMaterials, completeMaterials, collectDetached, type MaterialStep } from "./material-reach";
import { applyChosenRepair, chosenRepairInputs } from "./chosen-repair";
import { applyUnshackle, unshackleTool, afterUnshackleFailure } from "./unshackle";
import { currentRules, personalMaterial, physicalRisk, characterCapabilities, investigateSound, looseMaterial } from "./world-rules";
import { expandArchive, type JournalArchive } from "./save-archive";
import { maintainLivingLinks, releaseLivingMaterial, adoptCurrentRules, beginLiving, validateLivingEffect, applyLivingEffect, afterLivingEffect, livingAfterTurn, screened, livingContext, type LivingState } from "./living-world";
/** Free expedition v1. Released practice engines remain frozen. */
import { combatEffect, combatBonus, combatContext, isAttack, journeyLost, opponents, provoke, retaliation, subdued, validateCombat, vitality, type Combat } from "./combat";
import { ROOMS, roomDisplayDefinition, roomDefinition, isMountedTorch, startingThings } from "./rooms";
import { walkRoute, floorPlace, validPoint, type Point } from "./navigation";
import { roomLayout } from "./scene-layout";
import {afterDeepEffect,afterDeepFailure,applyDeepEffect,deepContext,liftReady,maintainDeepState,validateDeepEffect,worksPassable} from "./deep-rules";
export { SAVE_KEY, GUIDE_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, OPENING_SAVE_KEY } from "./save-keys";
import {tyingMaterial,tiedOpenMaterial} from "./tied-support";
import {hasLockedChain,restraintDescription} from './restraint-description';
import {isGateToll,tollOperation,applyGateToll,validateGateToll} from './gate-toll';

export const TAGS = ["wooden", "metal", "cloth", "flexible", "portable", "edible", "burning", "wet", "broken", "open", "bound", "distracted", "friendly", "disguised", "quiet", "tool", "barrier"] as const;
export type Tag = typeof TAGS[number];
export const PLACES = ["entry", "table", "gate", "player", "gary", "milo", "kevin", "witness", "echo", "thud", "overseer", "rune-keeper", "court-king", "court-queen"] as const;
export type Place = typeof PLACES[number];
export type Thing = { id: string; name: string; kind: "person" | "object"; place: Place; tags: Tag[]; description: string; room: number | "party"; water?: number; litAt?: number; operatedAt?: number; position?: Point };
export type Effect = { kind: "read" | "operate" | "rearm" | "throw" | "tag" | "move" | "craft" | "forge-guard" | "forge-pry" | "unshackle" | "fit-repair" | "assist-repair" | "sword" | "consume" | "say" | "pour" | "smother" | "muffle" | "brace" | "detach" | "sound" | "wait" | "travel" | "strike" | "defend" | "disarm" | "retreat" | "connect" | "trigger" | "repair" | "climb" | "remember" | "forget" | "promise" | "rest" | "reflect" | "contact" | "help" | "agreement" | "place"; target: string; tag: Tag; enabled: boolean; place: Place; materials: string[]; name: string; traits: Tag[]; text: string };
export const CONDITIONS = ["return-key", "no-fire", "spare-gary"] as const;
export type Condition = typeof CONDITIONS[number];
export const PROMISES: Record<Condition, string> = {
  "return-key": "Return Gary’s key intact before leaving the Watch Room.",
  "no-fire": "Start no new fires until the expedition ends.",
  "spare-gary": "Do not tie Gary up during this expedition.",
};
export type Agreement = { id: string; condition: Condition; status: "active" | "kept" | "broken" | "released"; madeAt: number; resolvedAt: number | null; borrowed: boolean };
export type Proposal = { garyDecision: "none" | "accepts-deal" | "counteroffer"; status: "ready" | "clarify"; understanding: string; assumption: string; reason: string; risk: "safe" | "uncertain" | "bold"; effects: Effect[]; agreements: Condition[] };
export type ActorPositions = Record<string, Point>;
export type Entry = { proposal: Proposal; roll: number; scene?: ActorPositions } | { walk: Point; company?: CompanyPosition };
export type Save = { repairSupportEntries?: number; discoveryVersion?: 1; discoveryEntries?: number; campaignVersion?: 1; echoReserveVersion?: 1; version: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16; scenario?: JourneyScenario; origin?: Save; legacyEntries?: number; contactEntries?: number; materialEntries?: number; helperEntries?: number; reportEntries?: number; soundEntries?: number; spacingEntries?: number; miloWaitEntries?: number; runId: string; entries: Entry[]; archive?: JournalArchive };
export type Attachment = { material: string; target: string; mode: "smother" | "muffle" | "brace" };
export type Report = { id: string; kind: "fire" | "construction" | "restraint" | "theft" | "violence"; detail: string; madeAt: number; dueAt: number; status: "pending" | "sent" | "stopped"; physical?: true };
export type World = { repairSupportRules?: 1; discovery?: DiscoveryState; swordCustody?: SwordCustody; campaign?: CampaignState; swordSheathed?: true; thudHome?: ThudHome; echoReserve?: EchoReserve; opening?: OpeningState; miloWaiting?: MiloWaiting; miloHome?: MiloHome; scenario?: JourneyScenario; company?: MiloCompany; courier?: ReportCourier; helper?: MiloTask; living?: LivingState; actors?: ActorPositions; combat?: Combat; navigation?: { point: Point; anchorPlace: Place }; room: number; visited: number[]; reports: Report[]; runId: string; turn: number; alert: number; things: Thing[]; memories: string[]; won: boolean; agreements: Agreement[]; garyTrust: number; garyPermission: boolean; attachments: Attachment[]; lastSound: { source: string; place: Place; turn: number; point?: Point } | null };
export const MAX_TURNS = 120;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
export const initialWorld = (runId: string): World => ({ room: 0, visited: [0], reports: [], runId, turn: 0, alert: 0, things: startingThings(), memories: [], won: false, agreements: [], garyTrust: 0, garyPermission: false, attachments: [], lastSound: null });
const keys = (v: object, names: string[]) => Object.keys(v).sort().join() === names.sort().join();
const text = (v: unknown, n: number): v is string => typeof v === "string" && v.length <= n && !/[<>\u0000-\u001f]/.test(v);
const member = <T,>(v: unknown, values: readonly T[]): v is T => values.includes(v as T);
export function validProposal(v: unknown): v is Proposal {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const p = v as Proposal;
  return keys(p, ["status", "understanding", "assumption", "reason", "risk", "effects", "agreements", "garyDecision"]) && member(p.status, ["ready", "clarify"]) && member(p.risk, ["safe", "uncertain", "bold"])
    && text(p.understanding, 240) && p.understanding.trim().length > 0 && text(p.assumption, 240) && text(p.reason, 240)
    && member(p.garyDecision, ["none", "accepts-deal", "counteroffer"])
    && Array.isArray(p.agreements) && p.agreements.length <= 3 && new Set(p.agreements).size === p.agreements.length && p.agreements.every(c => member(c, CONDITIONS))
    && (p.garyDecision === "accepts-deal" ? p.agreements.length > 0 : p.agreements.length === 0)
    && (p.status !== "clarify" || (p.agreements.length === 0 && p.garyDecision === "none"))
    && Array.isArray(p.effects) && p.effects.length <= 6 && (p.status === "clarify" ? p.effects.length === 0 : p.effects.length > 0)
    && (p.garyDecision !== "counteroffer" || p.effects.every(e => e?.kind === "say"))
    && p.effects.every(e => e && keys(e, ["kind", "target", "tag", "enabled", "place", "materials", "name", "traits", "text"])
      && member(e.kind, ["read", "operate", "rearm", "throw", "tag", "move", "craft", "forge-guard", "forge-pry", "unshackle", "fit-repair", "assist-repair", "sword", "consume", "say", "pour", "smother", "muffle", "brace", "detach", "sound", "wait", "travel", "strike", "defend", "disarm", "retreat", "connect", "trigger", "repair", "climb", "remember", "forget", "promise", "rest", "reflect", "contact", "help", "agreement", "place"]) && text(e.target, 48) && member(e.tag, TAGS) && typeof e.enabled === "boolean" && member(e.place, PLACES)
      && Array.isArray(e.materials) && e.materials.length <= 4 && e.materials.every(id => text(id, 48))
      && text(e.name, 60) && Array.isArray(e.traits) && e.traits.length <= 6 && e.traits.every(t => member(t, TAGS)) && text(e.text, 240));
}
export function relationship(world: World): string {
  if (world.agreements.some(a => a.status === "broken")) return "Gary remembers the promises you broke, even if you made things right later.";
  return world.garyTrust < 0 ? "Gary remembers a broken promise." : world.garyTrust > 0 ? "Gary remembers you keeping your word." : "Gary is still deciding whether to trust you.";
}
export const here = (w: World) => w.things.filter(t => t.room === w.room || t.room === "party");
export const watcher = (w: World) => here(w).find(t => t.id === roomDefinition(w.room).watcher && (currentRules(w) ? characterCapabilities(w,t.id).canWatch : !subdued(w, t.id)));
const door = (w: World) => w.things.find(t => t.id === roomDefinition(w.room).door)!;
const npcHolder = (place: string) => ["gary", "kevin", "witness", "echo", "thud", "overseer", "rune-keeper", "court-king", "court-queen"].includes(place);
const carried = (t: Thing) => t.place === "player" || t.place === "milo";
const intactLoose = (w: World, t: Thing) => !t.tags.some(tag => tag === "broken" || tag === "burning") && !w.attachments.some(a => a.material === t.id || a.target === t.id);
const getHere = (w: World, id: string) => { const t = here(w).find(t => t.id === id); if (!t) throw new Error("That person or object is not in this room or travelling with you."); return t; };
export const echoKnowledge = (w: World) => [...new Set(w.reports.filter(r => r.status === "sent").map(r => r.kind))];
function settle(world: World, agreement: Agreement, status: "kept" | "broken", changes: string[], resolvedAt = world.turn + 1) {
  if (agreement.status !== "active") return;
  agreement.status = status; agreement.resolvedAt = resolvedAt;
  world.garyTrust = Math.max(-3, Math.min(3, world.garyTrust + (status === "kept" ? 1 : -1)));
  changes.push(`Promise ${status}: ${PROMISES[agreement.condition]}`);
  if (status === "broken") {
    world.garyPermission = false;
    const gary = world.things.find(t => t.id === "gary")!;
    gary.tags = gary.tags.filter(t => t !== "friendly");
    world.alert = Math.min(5, world.alert + 1);
    changes.push("Gary withdraws his help. His suspicion rises by 1 (up to 5).");
  } else changes.push("Gary remembers that you kept your word.");
}
function followPromises(world: World, effect: Effect, changes: string[]) {
  const keyNow = world.things.find(t => t.id === "key");
  const oldLoan = [...world.agreements].reverse().find(a => a.condition === "return-key");
  if (oldLoan?.status === "kept" && !world.living?.gifts?.key?.previousLoans.includes(oldLoan.id) && (!keyNow || keyNow.place !== "gary" || keyNow.tags.includes("broken"))) {
    if (currentRules(world)) world.garyTrust = Math.max(-3, world.garyTrust - 1);
    oldLoan.status = "active"; oldLoan.borrowed = true; oldLoan.resolvedAt = null;
    changes.push("You have taken the key again. Your promise to return it still applies.");
  }
  for (const a of world.agreements.filter(a => a.status === "active")) {
    if (a.condition === "no-fire" && (effect.kind === "tag" && effect.tag === "burning" && effect.enabled || fireThrow(world,effect))) settle(world, a, "broken", changes);
    if (a.condition === "spare-gary" && effect.kind === "tag" && effect.target === "gary" && effect.tag === "bound" && effect.enabled) settle(world, a, "broken", changes);
    if (a.condition === "return-key") {
      const key = world.things.find(t => t.id === "key");
      if (!key || key.tags.includes("broken")) settle(world, a, "broken", changes);
      else if (key.place !== "gary") a.borrowed = true;
      else if (a.borrowed) settle(world, a, "kept", changes);
    }
  }
}
function finishPromises(world: World, changes: string[]) {
  for (const a of world.agreements.filter(a => a.status === "active")) {
    const key = world.things.find(t => t.id === "key");
    settle(world, a, a.condition === "return-key" && (!key || key.place !== "gary" || key.tags.includes("broken")) ? "broken" : "kept", changes, world.turn);
  }
}
export function roomConditions(world: World) {
  const flames = here(world).filter(t => t.tags.includes("burning"));
  return { dark: flames.length === 0, smoke: flames.some(t => !isMountedTorch(t)), fires: flames.filter(t => !isMountedTorch(t)).map(t => t.id), braced: world.attachments.some(a => a.target === roomDefinition(world.room).door && a.mode === "brace") || holdingGate(world), water: here(world).reduce((sum, t) => sum + (t.water ?? 0), 0) };
}
export function itemCondition(world: World, thing: Thing): string {
  const attached = world.attachments.find(a => a.material === thing.id);
  const support = world.attachments.filter(a => a.target === thing.id);
  const linked=world.living?.links.find(a=>a.material===thing.id);
  const helper = activeHold(world) && ["milo",world.helper!.item,world.helper!.target].includes(thing.id) ? `Milo: ${helperStatus(world)} Stop or change his task to release the material.` : "";
  return [world.combat?.burns?.[thing.id] ? `On fire: 2 damage after each of the next ${Math.max(0,world.combat.burns[thing.id].litAt+2-world.turn)} room actions. Water puts it out; existing injuries remain.` : "", hasLockedChain(world, thing) ? "Locked iron chain. The Iron key opens the shackle; a suitable tool can force it in a bold attempt." : "", agreementDescription(world, thing.id), helper, linked ? `${{restraint:"Binding",disguise:"Disguise worn by",tether:"Tied to"}[linked.kind]} ${world.things.find(t=>t.id===linked.target)?.name}. Detach before reusing.` : "", ...(world.living?.links.filter(a=>a.target===thing.id)??[]).map(a=>`${{restraint:"Bound with",disguise:"Disguise",tether:"Connected cord"}[a.kind]}: ${world.things.find(t=>t.id===a.material)?.name}.`), ...(world.living?.functions[thing.id]??[]).map(f=>f==='heat-guard'?'Protects your hands at hot controls while carried.':f==='heavy-pry'?'Can break heavy machinery in a bold attempt while carried.':`Can act as a ${f}`), thing.water !== undefined ? `${thing.water} water ${thing.water === 1 ? "measure" : "measures"} left` : "", attached ? `Attached to ${world.things.find(t => t.id === attached.target)?.name ?? "an object"}` : "", ...support.map(a => `${a.mode === "brace" && deeperJourney(world) && ["works-pump","lift-winch","foundry-forge","office-register"].includes(thing.id) ? "Fitted with" : `${a.mode === "brace" ? "Held open" : a.mode === "muffle" ? "Muffled" : "Covered"} by`} ${world.things.find(t => t.id === a.material)?.name}`)].filter(Boolean).join(" · ");
}
function releaseAttachment(world: World, attachment: Attachment, changes: string[], damaged = false) {
  world.attachments = world.attachments.filter(a => a !== attachment);
  const target = world.things.find(t => t.id === attachment.target);
  if(world.living && target?.id==="stores-door" && attachment.mode==="brace") {target.tags=[...target.tags.filter(t=>t!=="open"),"broken"];changes.push("Without its supporting boards, the ramp is unsafe again.");}
  // Automatic loss of a fitted repair must stop its machine. Old journals
  // retain their original outcome until their explicit future-entry boundary.
  if (damaged && world.repairSupportRules === 1 && attachment.mode === "brace" && target && ["works-pump", "lift-winch", "foundry-forge"].includes(target.id)) {
    if (!target.tags.includes("broken")) target.tags.push("broken");
    target.name = target.id === "works-pump" ? "Broken water pump" : target.id === "lift-winch" ? "Broken lift winch" : "Cracked forge";
    changes.push(target.name + " stops working when its fitted repair part is lost.");
  }
  if (target && attachment.mode === "muffle") target.tags = target.tags.filter(t => t !== "quiet");
  changes.push(`${world.things.find(t => t.id === attachment.material)?.name ?? "The material"} is no longer attached to ${target?.name ?? "the object"}.`);
}
function materialEffect(world: World, e: Effect, risk: Proposal["risk"], changes: string[]): boolean {
  if (!["pour", "smother", "muffle", "brace", "detach", "sound", "wait"].includes(e.kind)) return false;
  if (e.kind === "wait") { changes.push("You wait and watch the room for one turn."); return true; }
  const get = (id: string) => getHere(world, id);
  const target = get(e.target);
  const accessible = (t: Thing) => {
    if (npcHolder(t.place)) throw new Error(`Obtain ${t.name} before using it.`);
    if (t.tags.includes("broken") || t.tags.includes("burning")) throw new Error(`${t.name} is damaged or burning and cannot be used as a tool.`);
    if (world.attachments.some(a => a.material === t.id)) throw new Error(`Detach ${t.name} before using it elsewhere.`);
  };
  if (e.kind === "detach") {
    const attachment = world.attachments.find(a => a.material === target.id);
    if (!attachment) throw new Error("That material is not attached to anything.");
    const holder = get(attachment.target);
    if (npcHolder(holder.place)) throw new Error("Obtain the wrapped object before taking its wrapping.");
    releaseAttachment(world, attachment, changes); collectDetached(world, target.id, changes); return true;
  }
  if (e.kind === "sound") {
    accessible(target);
    if (target.kind !== "object" || !target.tags.includes("metal") || target.tags.includes("quiet")) throw new Error("An audible distraction needs an intact, unmuffled metal object to ring or strike.");
    const gary = watcher(world);
    if (gary && risk === "safe") throw new Error("Drawing a watcher’s attention is uncertain; they may ignore the sound.");
    const place = !["entry", "table", "gate"].includes(target.place) ? get(target.place).place : target.place;
    world.lastSound = { source: target.id, place, turn: world.turn + 1, ...(target.position ? {point:roomLayout(world).pointFor(target.id)} : {}) };
    if (currentRules(world)) { changes.push(`${target.name} rings at the ${place}. ${investigateSound(world, roomDefinition(world.room).watcher, place)}`); return true; }
    if (gary && !gary.tags.includes("bound")) { gary.place = place; gary.tags = [...new Set([...gary.tags, "distracted" as const])]; }
    changes.push(`${target.name} rings at the ${place}. ${!gary ? "There is no watcher here to draw away." : gary.tags.includes("bound") ? `${gary.name} hears it but cannot follow.` : `${gary.name} investigates there through your next attempt.`}`);
    return true;
  }
  if (e.materials.length !== 1 || e.materials[0] === e.target) throw new Error("Choose one available source material, separate from the target.");
  const material = get(e.materials[0]); accessible(material);
  if (material.kind !== "object") throw new Error("Use an object as the material, not a person.");
  if (npcHolder(target.place)) throw new Error("Obtain that object before altering it.");
  if (e.kind === "pour") {
    if (target.kind === "person" && target.id !== "player" && target.id !== "milo" && risk === "safe") throw new Error("Pouring water over an unwilling person is uncertain, not guaranteed.");
    if (!material.water || target.tags.includes("wet") && !target.tags.includes("burning")) throw new Error("You need water remaining and something that is not already soaked.");
    extinguishPerson(world,target.id,changes);
    material.water--; target.tags = [...new Set([...target.tags.filter(t => t !== "burning"), "wet" as const])]; delete target.litAt;
    changes.push(`One measure from ${material.name} soaks ${target.name} and extinguishes any flame on it. ${material.water} measures remain.`);
    return true;
  }
  if (target.kind !== "object" || target.tags.includes("broken")) throw new Error("Choose an intact object to cover or support.");
  if (!material.tags.includes("portable") || world.attachments.some(a => a.target === material.id)) throw new Error("Use a loose portable material; detach its own attachments first.");
  if (world.attachments.some(a => a.target === target.id && a.mode === e.kind)) throw new Error("That object already has this kind of support.");
  if (e.kind === "smother") {
    if (!material.tags.includes("cloth") || !material.tags.includes("wet") || !target.tags.includes("burning")) throw new Error("A burning object can be smothered with available wet cloth. Soak the cloth first, or pour water directly.");
    target.tags = target.tags.filter(t => t !== "burning"); delete target.litAt;
    changes.push(`${material.name} covers and extinguishes ${target.name}. The cloth stays attached until you remove it.`);
  } else if (e.kind === "muffle") {
    if (!material.tags.includes("cloth") || !target.tags.includes("metal") || target.tags.includes("burning") || target.tags.includes("quiet")) throw new Error("Muffle an unmuffled metal object with available cloth.");
    target.tags.push("quiet"); changes.push(`${material.name} muffles ${target.name}. It can be moved quietly but will not create a ringing distraction.`);
  } else if (e.kind === "brace") {
    const tied = tyingMaterial(world,material);
    if (target.id !== roomDefinition(world.room).door || !target.tags.includes("open") || !(tied || material.tags.some(t => t === "wooden" || t === "barrier"))) throw new Error("Open the gate first, then hold it with loose wood, a barrier or a flexible line.");
    if(tied && target.id === "works-exit") throw new Error("A line at the flooded steps must secure a crossing. Use it as a safety line rather than tying the doorway.");
    if(tied && target.tags.includes("burning")) throw new Error("Extinguish the gate before tying a line to it.");
    changes.push(tied ? `${material.name} ties the gate open. The line stays here until you untie it; the watcher cannot shut the gate while it holds.` : `${material.name} holds the gate open. The watcher cannot shut it while this support remains intact.`);
  }
  material.place = target.place; material.room = target.room;
  world.attachments.push({ material: material.id, target: target.id, mode: e.kind as Attachment["mode"] });
  return true;
}
function passageOfTime(before: World, next: World, changes: string[], distractedThisTurn: boolean) {
  for (const t of next.things.filter(t => !isMountedTorch(t) && t.tags.includes("burning"))) {
    if (next.turn >= (t.litAt ?? next.turn) + 2) {
      t.tags = [...new Set([...t.tags.filter(tag => tag !== "burning"), "broken" as const])]; delete t.litAt;
      changes.push(`${t.name} burns out, damaged beyond use. Its smoke clears.`);
    }
  }
  for (const a of [...next.attachments]) {
    const material = next.things.find(t => t.id === a.material), target = next.things.find(t => t.id === a.target);
    if (!material || !target || material.tags.includes("broken") || material.tags.includes("burning")) releaseAttachment(next, a, changes, true);
    else { material.place = target.place; material.room = target.room; }
  }
  for (const gary of next.things.filter(t => t.kind === "person" && !["player", "milo"].includes(t.id))) {
    if (gary.tags.includes("distracted") && !(distractedThisTurn && gary.room === before.room)) {
      gary.tags = gary.tags.filter(t => t !== "distracted");
      if (!gary.tags.includes("bound") && !subdued(next, gary.id) && !(reportRules(next) && gary.id === "witness" && next.courier)) gary.place = "gate";
      if (gary.room === next.room && !subdued(next, gary.id)) changes.push(reportRules(next) && gary.id === "witness" && next.courier ? "The Witness turns their attention back to the report or gate." : `${gary.name} returns to watching the gate.`);
    }
  }
  if (next.lastSound && next.lastSound.turn < next.turn) next.lastSound = null;
  const guard = watcher(next), gate = door(next);
  if (!next.won && before.room === next.room && door(before).tags.includes("open") && gate.tags.includes("open") && guard && !swordPassageConsent(next,guard.id) && !(guard.id === "gary" && next.garyPermission) && !(openingGateConsent(next,guard) ?? guard.tags.some(t => ["friendly", "bound", "distracted"].includes(t))) && guard.place === "gate" && (guard.id !== "witness" || courierCanCloseGate(next)) && !roomConditions(next).braced) {
    gate.tags = gate.tags.filter(t => t !== "open"); changes.push(`${guard.name} shuts the unbraced gate. Permission, a distraction or a sturdy support would keep it open.`);
  }
  syncHatch(before,next);
  const prior = roomConditions(before), now = roomConditions(next);
  if (!prior.dark && now.dark) changes.push("The last flame is out. Darkness changes what the watcher can see.");
  if (prior.dark && !now.dark) changes.push("The room is lit again. Darkness no longer covers your movements.");
  if (!prior.smoke && now.smoke) changes.push("Smoke fills the room, obscuring the watcher’s view while the loose material burns.");
}
type PhysicalPhases = { support?: RoomBeat; reserveBefore?: World; reserveBeats?: RoomBeat[]; reserveQuench?: ReserveQuench; agendaBefore?: World; agendaBeats?: RoomBeat[]; companyBefore?: World; companyBeats?: RoomBeat[]; reportBefore?: World; reportBeats?: RoomBeat[]; helperBefore?: World; helperBeats?: RoomBeat[]; approaches?: ContactMotion[]; preparations?: MaterialStep[]; completion?: ContactMotion[]; responses?: ContactMotion[] };
function applyEffects(world: World, proposal: Proposal, requestedPlayer?: Point): { world: World; changes: string[] } & PhysicalPhases {
  const next = clone(world), changes: string[] = [], approaches: ContactMotion[] = [], preparations: MaterialStep[] = [], completion: ContactMotion[] = [];
  let support: RoomBeat | undefined;
  const get = (id: string) => getHere(next, id);
  const gary = next.things.find(t => t.id === "gary")!;
  if (proposal.effects.some(e => e.kind === "read")) {
    for (const e of proposal.effects) if (!applyDiscoveryRead(next, e, proposal, changes)) applyCampaignRead(next, e, proposal, changes);
    return { world: next, changes };
  }
  validateCombat(world, proposal);
  prepareSwordUse(next,proposal,changes);
  if (world.living && proposal.effects.some(e=>e.kind==="remember"||e.kind==="forget"||e.kind==="reflect") && (proposal.risk!=="safe" || proposal.agreements.length || !proposal.effects.every(e=>e.kind==="remember"||e.kind==="forget"||e.kind==="reflect"))) throw new Error("Keep a preference update separate from actions in the room. Remembering costs no turn.");
  if (proposal.effects.some(e => e.kind === "travel")) return travel(world, proposal);
  provoke(next, proposal, changes);
  if (proposal.garyDecision !== "none" && world.room !== 0) throw new Error("Gary is in the Watch Room. You cannot negotiate with him from here.");
  if (proposal.agreements.length) {
    if (proposal.risk === "safe") throw new Error("Gary can refuse a deal. Propose an uncertain or bold negotiation.");
    if (gary.tags.includes("bound") || subdued(world, "gary")) throw new Error("Untie Gary before negotiating his willing cooperation.");
    for (const condition of proposal.agreements) {
      if (next.agreements.some(a => a.condition === condition && a.status === "active")) throw new Error("That promise is already active; keep it instead of making it again.");
      const key = next.things.find(t => t.id === "key");
      if (condition === "return-key" && (!key || key.tags.includes("broken"))) throw new Error("Gary’s broken key cannot be promised back intact.");
      next.agreements.push({ id: `promise-${world.turn + 1}-${condition}`, condition, status: "active", madeAt: world.turn + 1, resolvedAt: null, borrowed: condition === "return-key" && key?.place !== "gary" });
      changes.push(`You promise Gary: ${PROMISES[condition]}`);
    }
    next.garyPermission = true;
    changes.push("In return, Gary lets you borrow his key, free Milo and use the gate. His other belongings are not included. Breaking a promise ends this help.");
  }
  let foodOffered = false;
  const consent = (person = watcher(next)) => !person || (openingGateConsent(next,person) ?? (subdued(next, person.id) || person.tags.some(tag => ["friendly", "distracted", "bound"].includes(tag))));
  for (const [i, e] of proposal.effects.entries()) {
    validateDiscoveryEffect(next,e);
    if (isDiscoveryOperation(next,e)) {
      const prior=clone(next);
      if (applyDiscoveryEffect(next,e,proposal,changes,approaches)) { followPromises(next,e,changes); afterLivingEffect(prior,next,e,changes); continue; }
    }
    if (isGateToll(e)) {
      validateGateToll(next,e,proposal);
      const operation=tollOperation(e), tag=operationTag(operation), operationPlan={...proposal,effects:[operation]};
      validateHatch(next,tag,operationPlan); validateDeepEffect(next,tag,operationPlan); validateHeartEffect(next,tag,operationPlan); validateLivingEffect(next,tag);
      const prior=clone(next);
      interruptHelper(next,tag,changes);
      applyGateToll(next,e,proposal,changes,approaches);
      followPromises(next,tag,changes); afterLivingEffect(prior,next,tag,changes); afterDeepEffect(prior,next,tag,changes); afterHeartEffect(prior,next,tag,changes);
      continue;
    }
    if (e.kind === "operate" && isNpcUnshackle(e)) {
      const prior = clone(next);
      applyNpcUnshackle(next, e, proposal, changes, approaches);
      afterLivingEffect(prior, next, e, changes);
      continue;
    }
    if (e.kind === "operate") {
      const tag = operationTag(e);
      validateOperation(next, e, proposal);
      validateHatch(next, tag, proposal); validateDeepEffect(next, tag, proposal); validateHeartEffect(next, tag, proposal); validateLivingEffect(next, tag);
      if (!e.enabled && tiedOpenMaterial(next, e.target)) throw new Error("Untie the supporting line before closing it.");
      const prior = clone(next);
      interruptHelper(next, tag, changes);
      applyOperation(next, e, proposal, changes, approaches);
      followPromises(next, tag, changes); afterLivingEffect(prior, next, tag, changes); afterDeepEffect(prior, next, tag, changes); afterHeartEffect(prior, next, tag, changes);
      continue;
    }
    if (!miloIsPresent(next) && e.place === "milo" && (e.kind === "move" || isConstruction(e))) throw new Error("Milo is not here. Keep the item yourself or leave it here; you cannot hand it to him remotely.");
    if (applyThudHome(next, e, proposal, changes, approaches)) continue;
    if (applyMiloHome(next, e, proposal, changes, approaches)) continue;
    if (applySwordCustody(next,e,proposal,changes,approaches)) continue;
    if (applySwordStance(next,e,proposal,changes)) continue;
    beginCollaboration(next,e,changes);
    const detachHeld = activeHold(next) && e.kind === "detach" && e.target === next.helper!.item;
    interruptCompany(next, e, changes);
    if (applyCompany(next, e, proposal, changes)) continue;
    interruptHelper(next, e, changes);
    if (applyHelper(next, e, proposal, changes)) continue;
    validateHatch(next, e, proposal);
    validateDeepEffect(next,e,proposal);
    if(e.kind === "tag" && e.tag === "open" && !e.enabled && tiedOpenMaterial(next,e.target)) throw new Error("Untie the supporting line before closing it.");
    validateHeartEffect(next,e,proposal);
    validateLivingEffect(next, e);
    if (e.kind === "unshackle") unshackleTool(next, e);
    if (e.kind === "fit-repair" || e.kind === "assist-repair") chosenRepairInputs(next, repairEffect(e));
    if (currentRules(next)) { const minimum = physicalRisk(next, [e]); if (minimum === "bold" && proposal.risk !== "bold" || minimum === "uncertain" && proposal.risk === "safe") throw new Error(minimum === "bold" ? (e.kind === "unshackle" && e.target === "thud" ? "Forcing Thud’s iron clasp with the chosen tool needs a bold attempt." : e.kind === "unshackle" ? "Forcing Milo’s chain with the chosen tool needs a bold attempt, even if you also carry the key." : "Opening Milo’s chain without the key needs a bold attempt with a suitable tool.") : "Moving burning material is risky. Extinguish it first, or allow for the danger."); }
    validateOpeningAccess(next,e,proposal);
    const placement = e.kind === "place" ? preparePlacement(next, e, preparations, changes, requestedPlayer) : undefined;
    prepareMaterials(next, repairEffect(e), proposal, preparations, changes);
    prepareContact(next, e, proposal, approaches);
    prepareAlongside(next,e,approaches);
    support = prepareCollaboration(next,e,approaches,changes) ?? support;
    const prior = clone(next);
    if (placement) { applyPlacement(next, e, placement, changes); if(next.living?.functions[e.target]?.includes("screen") && watcher(next)) changes.push(screened(next) ? "You have cover from the watcher at this spot. Walking away can expose you again." : "Your current position is still visible to the watcher."); followPromises(next, e, changes); afterLivingEffect(prior,next,e,changes); continue; }
    if (detachHeld) { collectDetached(next,e.target,changes); continue; }
    if (e.kind === "contact") {
      if (!contactRules(next)) throw new Error("Physical gestures need a current free expedition.");
      changes.push(`You ${CONTACT_GESTURES[e.name as keyof typeof CONTACT_GESTURES]} ${get(e.target).name}.`);
      continue;
    }
    if (applyChosenRepair(next, repairEffect(e), proposal, changes)) { afterLivingEffect(prior, next, e, changes); continue; }
    if (applyUnshackle(next, e, changes)) { afterLivingEffect(prior, next, e, changes); continue; }
    if (applyItemAgreement(next, e, proposal, changes)) {
      if (isCustodyReceipt(e)) {
        // Custody changes still honour existing loan terms. Unlike a gift,
        // this agreement does not forgive or replace a return obligation.
        const transfer: Effect = {...e, kind: "move", target: e.materials[0], place: "player"};
        followPromises(next, transfer, changes); afterLivingEffect(prior, next, transfer, changes);
      }
      continue;
    }
    if (applyDeepEffect(next,e,proposal,changes)) { afterLivingEffect(prior,next,e,changes); continue; }
    if (applyHeartEffect(next,e,proposal,changes)) { afterLivingEffect(prior,next,e,changes); afterHeartEffect(prior,next,e,changes); continue; }
    if (applyLivingEffect(next, e, proposal, changes)) { afterLivingEffect(prior,next,e,changes); continue; }
    if (next.living && e.kind === "detach" && next.living.links.some(a => a.material === e.target)) { next.living.links = next.living.links.filter(a => { if(a.material !== e.target)return true; if(currentRules(next))releaseLivingMaterial(next,a); const person=next.things.find(t=>t.id===a.target); if(person?.id==="stores-door" && a.kind==="tether")person.tags=[...person.tags.filter(t=>t!=="open"),"broken"]; if(person && a.kind!=="tether")person.tags=person.tags.filter(t=>t!==(a.kind==="disguise"?"disguised":"bound")); return false; }); changes.push("The material is released from its current use."); collectDetached(next, e.target, changes); continue; }
    if (e.kind === "throw") followPromises(next,e,changes);
    if (combatEffect(next, e, proposal.risk, changes)) { afterLivingEffect(prior,next,e,changes); continue; }
    if (materialEffect(next, e, proposal.risk, changes)) { followPromises(next, e, changes); afterLivingEffect(prior,next,e,changes); afterDeepEffect(prior,next,e,changes); afterHeartEffect(prior,next,e,changes); continue; }
    if (isConstruction(e)) {
      if (!e.name.trim() || !e.text.trim() || !e.materials.length || new Set(e.materials).size !== e.materials.length || next.things.length >= (next.discovery?128:heartJourney(next)?96:64)) throw new Error("A construction needs available, distinct materials and a description.");
      const inputs = e.materials.map(get);
      if (inputs.some(t => t.tags.includes("broken") || (t.water ?? 0) > 0 || next.attachments.some(a => a.material === t.id || a.target === t.id))) throw new Error("Craft with intact, loose materials. Empty water containers and detach attached materials first.");
      if (inputs.some(t => t.tags.includes("burning"))) throw new Error("Put out burning materials before building with them.");
      if (inputs.some(t => t.kind !== "object" || !t.tags.includes("portable") || npcHolder(t.place))) throw new Error("You need to obtain those materials before building with them.");
      const allowed: Tag[] = ["tool", "barrier", "portable", "quiet", ...inputs.flatMap(t => t.tags).filter(t => !["burning", "broken", "edible"].includes(t))];
      if (e.traits.some(t => !allowed.includes(t))) throw new Error("The materials cannot give your construction that property.");
      next.things = next.things.filter(t => !e.materials.includes(t.id));
      next.things.push({ id: `made-${world.turn + 1}-${i}`, name: e.name.trim(), kind: "object", room: e.place === "player" ? "party" : next.room, place: e.place, tags: [...new Set(e.traits)], description: e.text });
      if (!["entry", "table", "gate", "player"].includes(e.place)) throw new Error("Build in the room or carry the result yourself first.");
      changes.push(`${inputs.map(t => t.name).join(" + ")} → ${e.name}. ${e.place === "player" ? "Carried by you." : `Placed at the ${e.place}.`}`);
      followPromises(next, e, changes); afterLivingEffect(prior,next,e,changes);
      afterHeartEffect(prior,next,e,changes);
      completeMaterials(next, e, completion);
      continue;
    }
    const t = get(e.target);
    if (t.kind === "person" && vitality(next, t.id).health === 0) throw new Error(`${t.name} has been defeated and cannot act or speak.`);
    if (e.kind === "say") {
      if (t.kind !== "person" || !e.text.trim()) throw new Error("Dialogue needs a person and something to say.");
      changes.push(`${t.name}: “${e.text}”`);
    } else if (e.kind === "move") {
      if (next.attachments.some(a => a.material === t.id)) throw new Error(`Detach ${t.name} before moving it separately.`);
      if (t.kind === "person" && !["entry", "table", "gate"].includes(e.place)) throw new Error("A person cannot go into someone's inventory.");
      if (t.place === e.place) continue;
      if (t.tags.includes("bound")) throw new Error(`${t.name} must be freed before moving.`);
      if (t.kind === "object" && t.tags.includes("burning") && proposal.risk === "safe") throw new Error("Moving a burning object is a risky attempt. Put it out or account for the risk.");
      if (t.kind === "object" && !t.tags.includes("portable")) throw new Error(`${t.name} is fixed in place.`);
      if (npcHolder(t.place) && e.place !== t.place && openingItemPermission(next,t) === undefined && !consent(get(t.place)) && !(t.place === "gary" && next.garyPermission && t.id === "key") && !(foodOffered && t.place === "gary" && proposal.risk === "uncertain") && proposal.risk !== "bold") throw new Error("Taking from an unwilling, attentive owner is a bold attempt.");
      if (t.kind === "person" && !["player", "milo"].includes(t.id) && !consent(t) && proposal.risk === "safe") throw new Error("An unwilling person will not move on command without a chance to refuse.");
      if (t.kind === "object" && t.tags.includes("edible") && e.place === "gary") foodOffered = true;
      if (npcHolder(e.place)) get(e.place);
      if (t.id === "player") delete next.navigation;
      const withoutPermission = openingItemPermission(next,t) === false && e.place !== itemOwner(next,t.id);
      delete t.position;
      t.place = e.place;
      if (t.kind === "object") t.room = carried(t) ? "party" : next.room;
      changes.push(`${t.name} → ${e.place === "player" ? "your satchel" : e.place}.`);
      if (withoutPermission) changes.push(`You take ${t.name} without permission. Ownership does not change.`);
    } else if (e.kind === "consume") {
      if (next.attachments.some(a => a.material === t.id || a.target === t.id)) throw new Error("Detach attached materials before using an object up.");
      if (t.kind !== "object" || !t.tags.includes("portable") || npcHolder(t.place)) throw new Error("You cannot use up an item you do not have access to.");
      next.things = next.things.filter(other => other.id !== t.id);
      changes.push(`${t.name} is used up.`);
    } else {
      if (npcHolder(t.place)) throw new Error("Obtain the object before changing its properties.");
      if (e.tag === "broken" && e.enabled && !here(next).some(o => carried(o) && o.tags.includes("tool") && o.tags.some(tag => tag === "metal" || tag === "wooden") && (currentRules(next) ? looseMaterial(next,o) : intactLoose(next, o)))) throw new Error("Breaking an object needs an intact suitable tool you carry.");
      const physical: Tag[] = ["open", "burning", "wet", "broken", "quiet"];
      const personal: Tag[] = ["bound", "distracted", "friendly", "disguised", "wet", "quiet"];
      if (!(t.kind === "person" ? personal : physical).includes(e.tag)) throw new Error("That change does not fit this person or object.");
      if (t.tags.includes(e.tag) === e.enabled) continue;
      if (e.tag === "wet" && e.enabled) throw new Error("Use a pour effect with water from an available container to soak something.");
      if (e.tag === "burning" && !e.enabled) throw new Error("Pour water on the flame or smother it with wet cloth; name the material you use.");
      if (e.tag === "quiet" && t.kind === "object" && e.enabled) throw new Error("Muffle the object with cloth instead of silencing it without a material.");
      if (e.tag === "quiet" && !e.enabled && next.attachments.some(a => a.target === t.id && a.mode === "muffle")) throw new Error("Detach the wrapping to make this object audible again.");
      if (e.tag === "broken" && !e.enabled) throw new Error("Broken objects need a real repair, which this room does not yet support.");
      if (e.tag === "burning" && e.enabled && (t.tags.includes("broken") || next.attachments.some(a => a.target === t.id && a.mode === "smother"))) throw new Error("Remove the wet covering first; charred material cannot be lit again.");
      if (t.id === "milo" && e.tag === "bound" && !e.enabled && !here(next).some(o => (o.id === "key" && !o.tags.includes("broken") && ["player", "milo"].includes(o.place)) || (proposal.risk === "bold" && !o.tags.includes("broken") && (o.tags.includes("metal") && o.tags.includes("tool") || next.living?.functions[o.id]?.includes("lever")) && !npcHolder(o.place) && (!currentRules(next) || looseMaterial(next,o))))) throw new Error("Milo's iron chain needs the key, or a bold attempt with a suitable metal tool.");
      if (t.id === roomDefinition(next.room).door && e.tag === "open" && e.enabled && !consent() && !(watcher(next)&&swordPassageConsent(next,watcher(next)!.id)) && !(next.room === 0 && next.garyPermission) && proposal.risk !== "bold") throw new Error("Opening a watched gate is a bold attempt; win the watcher’s help or divert them first.");
      if (e.tag === "burning" && e.enabled && (!t.tags.some(tag => ["wooden", "cloth"].includes(tag)) || t.tags.includes("wet") || !here(next).some(o => o.tags.includes("burning")))) throw new Error("Fire needs a dry combustible object and a flame.");
      if (t.kind === "person" && !["player", "milo"].includes(t.id) && ["friendly", "distracted", "bound"].includes(e.tag) && e.enabled && proposal.risk === "safe") throw new Error("Changing someone’s mind or restraining them is uncertain, not guaranteed.");
      if (e.tag === "bound" && e.enabled) {
        const restraint = currentRules(next) ? personalMaterial(next,e) : here(next).find(o => o.kind === "object" && o.tags.includes("flexible") && !o.tags.some(tag => tag === "broken" || tag === "burning") && !npcHolder(o.place) && !next.attachments.some(a => a.material === o.id || a.target === o.id));
        if (!restraint) throw new Error("Restraints need intact, loose rope or another available flexible material.");
        next.things = next.things.filter(o => o.id !== restraint.id);
        changes.push(`${restraint.name} is used as restraints; it is no longer available for other uses.`);
      }
      if (e.tag === "disguised" && e.enabled && !(currentRules(next) ? personalMaterial(next,e) : here(next).some(o => o.tags.includes("cloth") && !o.tags.some(tag => tag === "broken" || tag === "burning") && o.place === "player" && !next.attachments.some(a => a.material === o.id || a.target === o.id)))) throw new Error("A disguise needs intact, loose clothing in your satchel.");
      if (e.tag === "burning" && e.enabled && !isMountedTorch(t)) {
        t.litAt = world.turn + 1;
        changes.push(`${t.name} will burn out after two more attempts. It will be damaged beyond use.`);
      }
      t.tags = e.enabled ? [...t.tags, e.tag] : t.tags.filter(tag => tag !== e.tag);
      if(deeperJourney(next)&&t.id==='works-sluice'&&e.tag==='open'&&e.enabled)t.operatedAt=world.turn+1;
      changes.push(`${t.name}: ${e.enabled ? "now " : "no longer "}${e.tag}.`);
    }
    followPromises(next, e, changes); afterLivingEffect(prior,next,e,changes); afterDeepEffect(prior,next,e,changes); afterHeartEffect(prior,next,e,changes);
  }
  clearHeldPositions(next);
  return { world: next, changes, ...(support ? {support} : {}), ...(contactRules(world) ? { approaches } : {}), ...(materialRules(world) ? { preparations, completion } : {}) };
}
export function preparation(world: World, p: Proposal): { bonus: number; reason: string } {
  const combat = combatBonus(world, p); if (combat) return combat;
  const guard = watcher(world), knowledge = world.room === 3 ? echoKnowledge(world) : [];
  const pastGuard = p.effects.some(e => e.kind === "move" && npcHolder(here(world).find(t => t.id === e.target)?.place ?? "") || e.kind === "tag" && e.target === roomDefinition(world.room).door && e.tag === "open" && e.enabled);
  if (!guard || !pastGuard) return { bonus: 0, reason: "" };
  if (screened(world)) return { bonus: 20, reason: "Your placed screen blocks the watcher’s view: +20 percentage points." };
  const c = roomConditions(world);
  if (c.smoke && (world.echoReserve || !knowledge.includes("fire"))) return { bonus: 20, reason: "Smoke conceals your attempt: +20 percentage points." };
  if (c.dark) return { bonus: 15, reason: "Darkness conceals your attempt: +15 percentage points." };
  if (!world.living && !knowledge.includes("construction") && here(world).some(t => carried(t) && t.tags.includes("barrier") && intactLoose(world, t))) return { bonus: 15, reason: "The barrier you brought gives cover: +15 percentage points." };
  if (world.things.find(t => t.id === "player")?.tags.includes("disguised")) return { bonus: 10, reason: "Your disguise supports this attempt: +10 percentage points." };
  return { bonus: 0, reason: !world.echoReserve && knowledge.includes("fire") && c.smoke ? "Echo received a fire report and has prepared for smoke. It adds no cover bonus here." : knowledge.includes("construction") ? "Echo received a construction report. A carried screen alone no longer provides extra cover." : "" };
}
export function counterPenalty(world: World, p: Proposal): number {
  if (world.room !== 3) return 0;
  const known = echoKnowledge(world);
  return p.effects.some(e => (known.includes("violence") && isAttack(e) || !world.echoReserve && known.includes("fire") && fireThrow(world,e)) && e.target === "echo" || known.includes("restraint") && e.kind === "tag" && e.target === "echo" && e.tag === "bound" && e.enabled || known.includes("theft") && e.kind === "move" && here(world).find(t => t.id === e.target)?.place === "echo") ? 15 : 0;
}
export function chance(world: World, p: Proposal): number {
  return p.risk === "safe" ? 100 : Math.min(95, Math.max(25, (p.risk === "uncertain" ? 80 : 55) - world.alert * 5 + preparation(world, p).bonus + (world.living?.opening ? 10 : 0) - counterPenalty(world, p)));
}
// A successful step may reuse only the effects computed by its immediately
// preceding validation in this call. No client snapshots or cross-turn cache.
function outcome(world: World, p: Proposal, success: boolean, requestedPlayer?: Point, prepared?: ReturnType<typeof applyEffects>) {
  const result: { world: World; changes: string[] } & PhysicalPhases = success ? prepared ?? applyEffects(world, p, requestedPlayer) : { world: clone(world), changes: [world.living ? "This step fails. Suspicion rises here; time still passes. Earlier completed steps remain." : "The attempt fails. The dungeon becomes more suspicious. None of your proposed changes happen; time still passes."] };
  if (!success) {
    if (p.effects.some(isNpcUnshackle)) result.changes.push(GARY_RELEASE_REFUSAL);
    prepareSwordUse(result.world,p,result.changes);
    if (contactRules(world) && !p.effects.some(e=>isGateToll(e)||isSwordCustodyEffect(e))) {
      result.approaches = []; if (materialRules(world)) result.preparations = [];
      for (const e of p.effects) { if(activeHold(result.world)) interruptHelper(result.world,e,result.changes); if(e.kind === "place") { interruptHelper(result.world,e,result.changes); preparePlacement(result.world,e,result.preparations ?? [],result.changes,requestedPlayer); } beginCollaboration(result.world,e,result.changes); prepareMaterials(result.world, repairEffect(e), p, result.preparations ?? [], result.changes); prepareContact(result.world, e, p, result.approaches); prepareAlongside(result.world,e,result.approaches); result.support=prepareCollaboration(result.world,e,result.approaches,result.changes) ?? result.support; }
    }
    provoke(result.world, p, result.changes);
    for (const e of p.effects.filter(e=>e.kind === "throw")) { followPromises(result.world,e,result.changes); landThrow(result.world,e,false,result.changes); }
    afterDeepFailure(result.world,p,result.changes);
    afterHeartFailure(result.world,p,result.changes);
    afterDiscoveryFailure(result.world,p,result.changes);
    for (const e of p.effects) afterUnshackleFailure(result.world,e,result.changes);
    // Attempting violence breaks a promise to spare someone even when it misses.
    for (const e of p.effects.filter(isAttack)) afterLivingEffect(world, result.world, e, result.changes);
  }
  result.world.turn++;
  if (!success) result.world.alert = Math.min(5, result.world.alert + 1);
  const distracted = success && p.effects.some(e => e.kind === "sound" || e.kind === "trigger" || e.target === watcher(world)?.id && e.kind === "tag" && e.tag === "distracted" && e.enabled);
  observe(world, result.world, p, success);
  if (contactRules(world)) {
    if (result.world.room !== world.room || result.world.won) delete result.world.actors;
    // A zone-changing effect invalidates only that actor’s old point. Contact
    // approaches themselves keep their checked positions between steps.
    for (const t of here(result.world).filter(t => t.kind === "person")) if (t.place !== here(world).find(b => b.id === t.id)?.place && result.world.actors) delete result.world.actors[t.id];
    result.responses = [];
  }
  restoreEchoPosition(world,result.world);
  // One courier route owns the Witness’s sound response in v10. The v9
  // construction-only exception remains exactly as recorded for older turns.
  const courierResponds = (requestedPlayer || soundResponseRules(world)) && world.room === 2 && reportRules(result.world) && (result.world.courier || result.world.reports.some(r => r.physical && r.status === "pending"));
  if (courierResponds && success && p.effects.some(e => e.kind === "sound" || e.kind === "trigger")) {
    // investigateSound's coarse zone is not a completed physical movement.
    result.world.things.find(t => t.id === "witness")!.place = world.things.find(t => t.id === "witness")!.place;
    if(soundResponseRules(world)) for(let i=0;i<result.changes.length;i++) result.changes[i]=result.changes[i].replace("The Witness investigates there through your next attempt.","The Witness hears the sound.");
  }
  if (!courierResponds) respondToPlacedSound(world,result.world,p,success,result.responses ?? [],result.changes);
  if(world.echoReserve&&success&&p.effects.some(e=>e.target==="echo"&&fireThrow(world,e)))result.reserveQuench=quenchEchoReserve(result.world,result.changes);
  advanceBurns(result.world,result.changes);
  if(result.world.combat?.burns && journeyLost(result.world)) result.world.won=false;
  retaliation(result.world, p, success, result.changes, result.responses);
  prepareCourier(world, result.world, p, success);
  maintainHold(result.world, result.changes);
  passageOfTime(world, result.world, result.changes, distracted);
  sendReports(result.world, result.changes);
  if (reportRules(result.world) && result.world.courier) {
    result.reportBefore = clone(result.world);
    result.reportBeats = advanceReports(world, result.world, result.changes, courierResponds && (soundResponseRules(world) || result.world.things.find(t => t.id === result.world.lastSound?.source)?.position) ? result.world.lastSound?.source : undefined);
  }
  if (result.world.won) { finishPromises(result.world, result.changes); result.changes.push(world.miloWaiting ? `You reach the surface alone. ${waitingMessage(world,true)} You can return to collect him.` : world.miloHome ? "You reach the surface. Milo is already safe at home. Your journey is complete." : heartJourney(world)&&[6,7,9,10].includes(world.room)?"You and Milo take the opened emergency route to the surface. Your choices at the Heart made this route available.":world.room===11&&heartJourney(world)?"You and Milo leave the Heart and reach the surface together. The machinery reflects the choices you actually made.":world.room===8&&deeperJourney(world)?"You and Milo raise the old lift and reach the surface together. Your choices brought you here.":"You and Milo pass Echo and reach the surface together. Your choices brought you here."); }
  maintainLivingLinks(result.world,result.changes);
  livingAfterTurn(world,result.world,p,success,result.changes);
  if (activeHelper(result.world)) {
    result.helperBefore = clone(result.world); result.helperBeats = advanceHelper(result.world, result.changes);
    for(const beat of result.helperBeats) if(beat.kind === "transfer" && beat.item) {
      const transfer: Effect = {kind:"move",target:beat.target,place:beat.item.place,tag:"quiet",enabled:false,materials:[],name:"",traits:[],text:""};
      followPromises(result.world, transfer, result.changes); afterLivingEffect(result.helperBefore, result.world, transfer, result.changes);
    }
  }
  syncWaitingMilo(result.world);
  if (activeCompany(result.world) && !result.world.miloWaiting) {
    result.companyBefore = clone(result.world); result.companyBeats = advanceCompany(result.world, result.changes);
  }
  maintainDeepState(world,result.world,result.changes);
  finishDiscoveryTurn(result.world,result.changes);
  clearHeldPositions(result.world);
  rememberEchoPosition(result.world);
  finishSwordCustodyTurn(world,result.world,result.changes);
  return result;
}
export function checkProposal(world: World, p: Proposal): { ok: boolean; reason: string; changes: string[]; failureChanges: string[]; chance: number } {
  try {
    if (!validProposal(p) || p.status !== "ready") throw new Error("Tilly needs a clearer attempt first.");
    if (journeyLost(world)) throw new Error("This journey has ended in defeat. Your journal is kept; start a new approach to play again.");
    if (isSurfaceReturn(world, p)) return {ok:true,reason:"",changes:[surfaceReturnText(world)],failureChanges:[],chance:100};
    if (world.won) throw new Error(world.miloWaiting ? "You are at the surface. Return to the dungeon to collect Milo or keep exploring." : "Milo is already out. Start another separate attempt to try a different approach.");
    if (world.turn >= turnLimit(world)) throw new Error("This expedition has reached 120 attempts. Start another journey to continue.");
    const departure=departureParts(world,p);
    if(departure) {
      const ready=checkProposal(world,departure.preparation);
      if(!ready.ok)throw new Error(ready.reason);
      const preview=finishJourneyRequest(world,p,resolveLivingSequence(world,p,0));
      if(!preview.success)throw new Error(preview.changes.at(-1)?.replace(/^The remaining plan stops: /,"")||"The passage is blocked.");
      return {ok:true,reason:"",changes:preview.changes,failureChanges:finishJourneyRequest(world,p,resolveLivingSequence(world,p,99)).changes,chance:ready.chance};
    }
    if (hasCraftReferences(p) || operationSequence(world,p) || world.discovery && p.effects.filter(e=>e.kind==="operate").length>1 && p.effects.some(e=>isDiscoveryOperation(world,e)) || p.effects.some(e=>e.kind === "sword" || e.kind === "help" && e.name === "alongside")) {
      if (hasCraftReferences(p)) validateCraftReferences(world, p);
      validateCombat(world, p);
      // Follow the same per-turn state changes as execution. A bulk preview has
      // neither the later created IDs nor intervening room reactions.
      const preview = finishJourneyRequest(world,p,resolveLivingSequence(world, p, 0));
      if (!preview.success) throw new Error(preview.changes.at(-1) || "The later step cannot happen yet.");
      return { ok: true, reason: "", changes: preview.changes, failureChanges: finishJourneyRequest(world,p,resolveLivingSequence(world, p, 99)).changes, chance: chance(world, p) };
    }
    if (!applyEffects(world, p).changes.length) throw new Error("That is already true. Describe what you want to change or ask someone a question.");
    return { ok: true, reason: "", changes: (world.living ? finishJourneyRequest(world,p,resolveLivingSequence(world,p,0)) : outcome(world,p,true)).changes, failureChanges: (world.living ? finishJourneyRequest(world,p,resolveLivingSequence(world,p,99)) : outcome(world,p,false)).changes, chance: chance(world, p) };
  } catch (error) { return { ok: false, reason: error instanceof Error ? error.message : "That attempt is unavailable.", changes: [], failureChanges: [], chance: 0 }; }
}
const finishJourneyRequest = (before: World, p: Proposal, result: Resolution) => finishCampaignRequest(before, p, finishOpeningRequest(before, p, result));
export type ExecutionCheck = { risk: Proposal["risk"]; threshold: number; draw: number };
export type Resolution = { check?: ExecutionCheck; world: World; changes: string[]; success: boolean; segments?: { before: World; proposal: Proposal; result: Resolution }[] } & PhysicalPhases;
export function resolve(world: World, p: Proposal, roll: number): Resolution {
  const checked = checkProposal(world, p);
  if (!checked.ok || !Number.isInteger(roll) || roll < 0 || roll > 99) throw new Error(checked.reason || "Invalid roll.");
  // An explicit return reopens the saved exit, without healing, rewinding the
  // escape turn, replaying reactions, or undoing settled obligations.
  if (isSurfaceReturn(world,p)) { const next=clone(world);next.won=false;next.memories=[...next.memories,surfaceReturnText(world)].slice(-20);return {world:next,changes:checked.changes,success:true}; }
  if (world.living) return finishJourneyRequest(world,p,resolveLivingSequence(world,p,roll));
  const success = roll < checked.chance, result = outcome(world, p, success);
  if (world.actors) {
    if (world.room !== result.world.room) delete result.world.actors;
    else result.world.actors = Object.fromEntries(Object.entries(world.actors).filter(([id]) => world.things.find(t => t.id === id)?.place === result.world.things.find(t => t.id === id)?.place));
  }
  result.world.memories = [...world.memories, `Turn ${result.world.turn}, ${roomDefinition(world.room).name}. ${p.understanding} ${success ? "Succeeded" : "Failed"}. ${result.changes.join(" ")}`].slice(-20);
  return { ...result, success, check: {risk:p.risk,threshold:checked.chance,draw:roll} };
}
/** Read-only replay observers derive presentation/history without changing saves or rules. */
export type ReplayObserver = (index: number, before: World, proposal: Proposal, result: Resolution) => void;
export function restoreSave(value: unknown, observeReplay?: ReplayObserver): World | null {
  try {
    if (!value || typeof value !== "object") return null;
    const s = value as Save;
    const fields = ["version", "runId", "entries", ...("repairSupportEntries" in s ? ["repairSupportEntries"] : []), ...(s.version >= 12 ? ["scenario"] : []), ...(s.version >= 14 && "origin" in s ? ["origin"] : []), ...("archive" in s ? ["archive"] : []), ...(s.version >= 5 ? ["legacyEntries"] : []), ...(s.version >= 6 ? ["contactEntries"] : []), ...(s.version >= 7 ? ["materialEntries"] : []), ...(s.version >= 8 ? ["helperEntries"] : []), ...(s.version >= 9 ? ["reportEntries"] : []), ...(s.version >= 10 ? ["soundEntries"] : []), ...(s.version >= 11 ? ["spacingEntries"] : []), ...(s.version >= 11 && "miloWaitEntries" in s ? ["miloWaitEntries"] : []), ...("echoReserveVersion" in s ? ["echoReserveVersion"] : []), ...("campaignVersion" in s ? ["campaignVersion"] : []), ...("discoveryVersion" in s ? ["discoveryVersion"] : []), ...("discoveryEntries" in s ? ["discoveryEntries"] : [])];
    if (!keys(s, fields) || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].includes(s.version) || !text(s.runId, 80) || !/^[\w-]{8,80}$/.test(s.runId) || !Array.isArray(s.entries) || s.entries.length > (s.version >= 4 ? 10000 : s.version === 1 ? MAX_TURNS : MAX_TURNS * 2 + 1)) return null;
    if("echoReserveVersion" in s && (s.version!==16||s.echoReserveVersion!==1))return null;
    if("campaignVersion" in s && (s.version!==16 || s.campaignVersion!==1 || s.echoReserveVersion!==1 || "origin" in s))return null;
    if(s.version>=12 && (s.scenario!==(s.version===12?SIDE_SCENARIO:s.version===13?EXPEDITION_SCENARIO:s.version===14?DEEPER_SCENARIO:HEART_SCENARIO) || [s.legacyEntries,s.contactEntries,s.materialEntries,s.helperEntries,s.reportEntries,s.soundEntries,s.spacingEntries].some(n=>n!==0)))return null;
    if(s.archive && s.version<4)return null;
    const entries=[...(s.archive?expandArchive(s.archive):[]),...s.entries];
    if(entries.length>10000)return null;
    if ("repairSupportEntries" in s && (s.version < 14 || !Number.isInteger(s.repairSupportEntries) || s.repairSupportEntries! < 0 || s.repairSupportEntries! > entries.length)) return null;
    if ("discoveryVersion" in s && (s.version < 12 || s.discoveryVersion !== 1)) return null;
    if ("discoveryEntries" in s && (s.discoveryVersion !== 1 || !Number.isInteger(s.discoveryEntries) || s.discoveryEntries! < 0 || s.discoveryEntries! > entries.length)) return null;
    if (s.version >= 5 && (!Number.isInteger(s.legacyEntries) || s.legacyEntries! < 0 || s.legacyEntries! > entries.length)) return null;
    if (s.version >= 6 && (!Number.isInteger(s.contactEntries) || s.contactEntries! < s.legacyEntries! || s.contactEntries! > entries.length)) return null;
    if (s.version >= 7 && (!Number.isInteger(s.materialEntries) || s.materialEntries! < s.contactEntries! || s.materialEntries! > entries.length)) return null;
    if (s.version >= 8 && (!Number.isInteger(s.helperEntries) || s.helperEntries! < s.materialEntries! || s.helperEntries! > entries.length)) return null;
    if (s.version >= 9 && (!Number.isInteger(s.reportEntries) || s.reportEntries! < s.helperEntries! || s.reportEntries! > entries.length)) return null;
    if (s.version >= 10 && (!Number.isInteger(s.soundEntries) || s.soundEntries! < s.reportEntries! || s.soundEntries! > entries.length)) return null;
    if (s.version >= 11 && (!Number.isInteger(s.spacingEntries) || s.spacingEntries! < s.soundEntries! || s.spacingEntries! > entries.length)) return null;
    if ("miloWaitEntries" in s && (!Number.isInteger(s.miloWaitEntries) || s.miloWaitEntries! < s.spacingEntries! || s.miloWaitEntries! > entries.length)) return null;
    if (s.version === 16 && "origin" in s) return null;
    const origin=s.version>=14?s.origin:undefined;
    if(origin && (!Number.isInteger(origin.version) || !(s.version===15?[14]:[11,13]).includes(origin.version) || origin.runId===s.runId || saveEventCount(s)>10000))return null;
    const originWorld=origin?restoreSave(origin,observeReplay):null;
    if(origin && (!originWorld || originWorld.room!==(s.version===15?8:3) || journeyLost(originWorld)))return null;
    let w = originWorld ? s.version===15?extendHeartJourney(clone(originWorld)):extendDeeperJourney(clone(originWorld)) : s.version >= 4 ? beginLiving(initialWorld(s.runId)) : initialWorld(s.runId);
    if(originWorld){w.won=false;w.runId=s.runId;if(originWorld.won)w.memories=[...w.memories,s.version===15?"You reached the surface by the Old Lift, then returned to explore the machinery below it.":"You reached the surface after Echo, then returned to look below the gate."].slice(-20);}
    else if(s.version===12)w=seedSideTrip(w);
    else if(s.version===13)w=seedExpandedJourney(w);
    else if(s.version===14)w=seedDeeperJourney(w);
    else if(s.version===15)w=seedHeartJourney(w);
    else if(s.version===16)w=seedOpening(seedHeartJourney(w));
    if(s.echoReserveVersion===1)w=seedEchoReserve(w);
    if(s.campaignVersion===1)w=seedCampaign(w);
    for (const [index,e] of entries.entries()) {
      if (index === s.repairSupportEntries) w.repairSupportRules = 1;
      if (s.discoveryVersion === 1 && index === (s.discoveryEntries ?? 0)) seedDiscovery(w);
      if (s.version >= 5 && index === s.legacyEntries) adoptCurrentRules(w);
      if (s.version >= 6 && index === s.contactEntries) w.living!.rules = 6;
      if (s.version >= 7 && index === s.materialEntries) w.living!.rules = 7;
      if (s.version >= 8 && index === s.helperEntries) w.living!.rules = 8;
      if (s.version >= 9 && index === s.reportEntries) w.living!.rules = 9;
      if (s.version >= 10 && index === s.soundEntries) w.living!.rules = 10;
      if (s.version >= 11 && index === s.spacingEntries) w.living!.rules = 11;
      if (index === s.miloWaitEntries) adoptLegacyWait(w);
      if (!e || typeof e !== "object") return null;
      if ("walk" in e) {
        if (s.version === 1 || !keys(e, "company" in e ? ["walk", "company"] : ["walk"]) || !validPoint(e.walk)) return null;
        w = applyWalkPosition(w, e.walk);
        if ("company" in e) applyCompanyPosition(w, e.company!);
        else if (following(w)) return null;
      } else {
        if (!keys(e, "scene" in e ? ["proposal", "roll", "scene"] : ["proposal", "roll"]) || !validProposal(e.proposal)) return null;
        const before = w, result = resolve(w, e.proposal, e.roll);
        w = result.world;
        if ("scene" in e) {
          if (s.version < 3 || !e.scene || Array.isArray(e.scene) || typeof e.scene !== "object") return null;
          const ids = here(w).filter(t => t.kind === "person").map(t => t.id);
          if (Object.keys(e.scene).length > ids.length || !Object.entries(e.scene).every(([id,point]) => ids.includes(id) && validPoint(point))) return null;
          // Visual positions, recorded once. Never recalculate old choreography
          // using a later layout, or reinterpret speech as a game effect.
          w.actors = clone(e.scene);
          syncWaitingMilo(w);
        }
        observeReplay?.(index+(origin ? saveEventCount(origin) : 0), before, e.proposal, result);
      }
    }
    if (s.version >= 5 && s.legacyEntries === entries.length) adoptCurrentRules(w);
    if (s.version >= 6 && s.contactEntries === entries.length) w.living!.rules = 6;
    if (s.version >= 7 && s.materialEntries === entries.length) w.living!.rules = 7;
    if (s.version >= 8 && s.helperEntries === entries.length) w.living!.rules = 8;
    if (s.version >= 9 && s.reportEntries === entries.length) w.living!.rules = 9;
    if (s.version >= 10 && s.soundEntries === entries.length) w.living!.rules = 10;
    if (s.version >= 11 && s.spacingEntries === entries.length) w.living!.rules = 11;
    if (s.miloWaitEntries === entries.length) adoptLegacyWait(w);
    if (s.discoveryVersion === 1 && (s.discoveryEntries ?? 0) === entries.length) seedDiscovery(w);
    if (s.repairSupportEntries === entries.length) w.repairSupportRules = 1;
    return w;
  } catch { return null; }
}
/** Exploration does not advance attempts, reports, fire or agreements. */
export type WalkMotion = { route: Point[]; companionRoute: Point[] };
export function planWalk(world: World, target: Point, from?: Point, miloFrom?: Point): WalkMotion & { world: World } {
  if (miloFrom && !validPoint(miloFrom)) throw new Error("Milo’s position is unavailable.");
  const movingWorld = following(world) && miloFrom ? {...world,actors:{...world.actors,milo:miloFrom}} : world;
  const route = walkRoute(movingWorld, target, from);
  if (!route) throw new Error("Choose a clear spot on the floor.");
  const next = applyWalkPosition(movingWorld, target);
  let companionRoute: Point[] = [];
  if (following(next)) {
    const path = companyRoute(next, miloFrom);
    applyCompanyPosition(next, {point:path?.at(-1) ?? miloFrom ?? roomLayout(world).pointFor("milo"), blocked:path === null});
    companionRoute = path ?? [];
  }
  return { world:next, route, companionRoute };
}
export function resolveWalk(world: World, target: Point, from?: Point): World {
  return planWalk(world,target,from).world;
}
/** Replay recorded positions without rechecking changeable art footprints.
 * Future room layouts must not make an existing journal unreadable. */
function applyWalkPosition(world: World, target: Point): World {
  if (!validPoint(target) || world.won || journeyLost(world) || world.things.find(t => t.id === "player")?.tags.includes("bound")) throw new Error("You cannot walk there now.");
  const next = clone(world), player = next.things.find(t => t.id === "player")!;
  const soundPoint = roomLayout(world).soundPoint;
  if (next.lastSound && !next.lastSound.point && soundPoint) next.lastSound.point = soundPoint;
  next.navigation = { point: { ...target }, anchorPlace: world.navigation?.anchorPlace ?? player.place };
  if (next.actors) next.actors.player = { ...target };
  player.place = floorPlace(target);
  return next;
}
export function walkingSave(save: Save, target: Point, from?: Point, miloFrom?: Point): Save {
  return walkingStep(save,target,from,miloFrom).save;
}
export function walkingStep(save: Save, target: Point, from?: Point, miloFrom?: Point): {save:Save;motion:WalkMotion} {
  const world = restoreSave(save);
  if (!world) throw new Error("This journey could not be read.");
  const motion = planWalk(world, target, from, miloFrom);
  return {save:saveWalkPosition(save, motion.world, target),motion};
}
/** Stop an in-flight walk at the visible feet before an explicit action. */
export function checkpointCompanyWalk(save: Save, feet: {player:Point;milo:Point}): Save {
  const w=restoreSave(save), last=save.entries.at(-1);
  if (!w || !following(w) || !last || !("walk" in last) || !last.company) return save;
  const next=applyWalkPosition(w,feet.player);
  applyCompanyPosition(next,{point:feet.milo,blocked:false});
  return saveWalkPosition(save,next,feet.player);
}
function saveWalkPosition(save: Save, walked: World, target: Point): Save {
  // Only the final position matters between attempts; repeated taps cannot grow the journal.
  const entries = save.entries.slice();
  if (entries.length && "walk" in entries[entries.length - 1] && entries.length + (save.archive?.events.length ?? 0) > Math.max(save.legacyEntries ?? 0, save.contactEntries ?? 0, save.materialEntries ?? 0, save.helperEntries ?? 0, save.reportEntries ?? 0, save.soundEntries ?? 0, save.spacingEntries ?? 0, save.miloWaitEntries ?? 0, save.repairSupportEntries ?? 0)) entries.pop();
  const version = save.version >= 3 ? save.version : 2;
  const base = restoreSave({ ...save, version, entries });
  const origin = base && roomLayout(base).pointFor("player");
  if (following(walked) || !origin || Math.hypot(origin.left - target.left, origin.top - target.top) >= 1) entries.push({ walk: { ...target }, ...(following(walked) ? { company:{point:roomLayout(walked).pointFor("milo"),blocked:walked.company!.status === "blocked"} } : {}) });
  const next: Save = { ...save, version, entries };
  if (!restoreSave(next)) throw new Error("That spot is no longer reachable.");
  return next;
}
export const binding = (s: Save) => JSON.stringify(s); // Exact local snapshot, not an authentication claim.
export function newLivingSave(): Save { return { version: 11, legacyEntries: 0, contactEntries: 0, materialEntries: 0, helperEntries: 0, reportEntries: 0, soundEntries: 0, spacingEntries: 0, runId: crypto.randomUUID(), entries: [] }; }
export function canReturnFromSurface(world: World): boolean {
  return world.won && (deeperJourney(world) || !!world.miloWaiting) && !journeyLost(world) && roomConnections(world).some(c=>c.destination!==4);
}
const surfaceReturnText=(world:World)=>`${travelsAlone(world) ? "You returned alone" : "You and Milo returned"} from the surface to ${roomDefinition(world.room).name}. Your earlier escape remains in the journal; health, belongings and consequences are unchanged.`;
/** Local journey control, not a new ability that Tilly can invent mid-attempt. */
export function returnFromSurfaceProposal(): Proposal {
  return {status:"ready",garyDecision:"none",agreements:[],understanding:"Return from the surface and keep exploring.",assumption:"Keep the completed escape and every consequence in the journal.",reason:"Reopen the saved exit without spending a turn or resetting anything.",risk:"safe",effects:[{kind:"travel",target:"return-from-surface",tag:"quiet",enabled:false,place:"entry",materials:[],name:"",traits:[],text:""}]};
}
function isSurfaceReturn(world:World,p:Proposal):boolean {
  const e=p.effects[0];
  return canReturnFromSurface(world) && p.risk==="safe" && p.garyDecision==="none" && p.agreements.length===0 && p.effects.length===1 && e.kind==="travel" && e.target==="return-from-surface" && e.tag==="quiet" && !e.enabled && e.place==="entry" && !e.materials.length && !e.name && !e.traits.length && !e.text;
}
/** The old journal is immutable evidence. This new save owns only subsequent actions. */
export function continueDeeperSave(source: Save): Save {
  if(![11,13].includes(source.version))throw new Error("Continue a current expedition, not a practice or legacy draft.");
  const world=restoreSave(source);
  if(!world || world.room!==3 || journeyLost(world))throw new Error("Reach Echo’s Threshold before continuing below it.");
  const copy=clone(source);
  const next:Save={version:14,scenario:DEEPER_SCENARIO,origin:copy,legacyEntries:0,contactEntries:0,materialEntries:0,helperEntries:0,reportEntries:0,soundEntries:0,spacingEntries:0,runId:crypto.randomUUID(),entries:[]};
  if(!restoreSave(next))throw new Error("The continuation could not be made without changing your earlier journey.");
  return next;
}
/** Chapter three is another explicit copy. Nested origins keep their own replay rules. */
export function continueHeartSave(source: Save): Save {
  if(source.version!==14)throw new Error('Continue a longer journey from the Old Lift.');
  const world=restoreSave(source);
  if(!world||world.room!==8||journeyLost(world))throw new Error('Reach the Old Lift before continuing below it.');
  const next:Save={version:15,scenario:HEART_SCENARIO,origin:clone(source),legacyEntries:0,contactEntries:0,materialEntries:0,helperEntries:0,reportEntries:0,soundEntries:0,spacingEntries:0,runId:crypto.randomUUID(),entries:[]};
  if(!restoreSave(next))throw new Error('The continuation could not be made without changing your earlier journey.');
  return next;
}
/** Origins are bounded by decreasing save versions; malformed/circular data is rejected. */
export function saveEventCount(save:Save):number {
  let count=0,current:Save|undefined=save;
  const seen=new Set<Save>();
  for(let depth=0;current;depth++){
    if(depth>2||seen.has(current)||!Array.isArray(current.entries))return Infinity;
    seen.add(current);count+=current.entries.length+(current.archive?.events.length??0);current=current.origin;
  }
  return count;
}
/** Upgrade only the future. Raw historical saves still replay their original rules. */
export function upgradeLivingSave(save: Save): Save {
  const repairUpgrade = save.version >= 14 && save.repairSupportEntries === undefined;
  if (save.version === 16 && !repairUpgrade) return save;
  const oldRules = [4,5,6,7,8,9,10].includes(save.version);
  if (!repairUpgrade && !oldRules && (save.version < 11 || save.miloWaitEntries !== undefined)) return save;
  const before = restoreSave(save);
  if (!before) throw new Error("This journey could not be read.");
  if (before.won || journeyLost(before)) return save;
  const boundary = save.entries.length + (save.archive?.events.length ?? 0);
  let next: Save = oldRules ? { ...save, version: 11, legacyEntries: save.version >= 5 ? save.legacyEntries : boundary, contactEntries: save.version >= 6 ? save.contactEntries : boundary, materialEntries: save.version >= 7 ? save.materialEntries : boundary, helperEntries: save.version >= 8 ? save.helperEntries : boundary, reportEntries: save.version >= 9 ? save.reportEntries : boundary, soundEntries: save.version >= 10 ? save.soundEntries : boundary, spacingEntries: boundary } : save;
  if (repairUpgrade) next = {...next,repairSupportEntries:boundary};
  if (hasLegacyWait(before)) next = {...next,miloWaitEntries:boundary};
  if (next === save) return save;
  if (!restoreSave(next)) throw new Error("This journey could not continue safely.");
  return next;
}
export const turnLimit = (w: World) => w.living ? Infinity : MAX_TURNS;
export function newSave(): Save { return { version: 1, runId: crypto.randomUUID(), entries: [] }; }

export function travelProposal(world: World, destination: number): Proposal {
  return { status: "ready", garyDecision: "none", agreements: [], understanding: destination === ROOMS.length ? deeperJourney(world) ? "Leave together for the surface." : "Leave together through the final gate." : `Travel together to ${roomDefinition(destination).name}.`, assumption: "Only things you or Milo carry come with you. Loose belongings and supports remain in their room.", reason: "Walking between connected rooms costs one turn. Pending reports and fires still progress.", risk: "safe", effects: [{ kind: "travel", target: String(destination), tag: "quiet", enabled: false, place: "entry", materials: [], name: "", traits: [], text: "" }] };
}
/** Fresh navigation only; historical travelProposal and saved entries retain
 * their original meaning. Do not force a guarded or locked route implicitly. */
export function departureProposal(world:World,destination:number):Proposal {
  const p=travelProposal(world,destination);
  if(world.discovery && world.room===0 && [12,13,14].includes(destination) && world.things.find(t=>t.id==='milo')?.tags.includes('bound') && !travelsAlone(world)) {p.understanding=`Explore ${roomDefinition(destination).name} alone.`;p.assumption="Milo is still chained here. He and his belongings stay in the Watch Room; return to free him.";}
  if(world.miloHome) {p.understanding=destination===4?"Leave for the surface. Milo is already safe at home.":`Travel alone to ${roomDefinition(destination).name}.`;p.assumption="Milo stays safely home. Only your carried belongings come with you.";}
  if(world.miloWaiting) {p.understanding=destination===4?"Leave for the surface alone.":`Travel alone to ${roomDefinition(destination).name}.`;p.assumption=`${waitingMessage(world)} He and his belongings stay behind.`;}
  const connection=roomConnections(world).find(c=>c.destination===destination);
  const door=world.things.find(t=>t.id===connection?.door);
  if(!materialRules(world)||!door||door.tags.includes("open"))return p;
  return {...p,understanding:`Open ${door.name}, then ${destination===4?"leave for the surface":`enter ${roomDefinition(destination).name}`}.`,reason:"Opening the passage and walking through it each take one turn.",effects:[{...p.effects[0],kind:"tag",target:door.id,tag:"open",enabled:true},...p.effects]};
}
function travel(world: World, proposal: Proposal): { world: World; changes: string[] } {
  if (proposal.effects.length !== 1 || proposal.agreements.length || proposal.risk !== "safe") throw new Error("Review travel separately from other actions, with safe risk.");
  if (opponents(world).length) throw new Error("An enemy is fighting you. Retreat, distract, persuade or subdue them before travelling.");
  const destination = Number(proposal.effects[0].target);
  const connection=roomConnections(world).find(c=>c.destination===destination);
  if (!Number.isInteger(destination) || String(destination) !== proposal.effects[0].target || !connection) throw new Error("Travel only to the next or previous connected room.");
  const travelling = clone(world), discoveryChanges: string[] = [];
  prepareDiscoveryTravel(travelling,destination,discoveryChanges);
  if (!travelsAlone(travelling) && miloIsHere(travelling) && travelling.things.find(t => t.id === "milo")!.tags.includes("bound")) throw new Error("Free Milo before travelling together.");
  if (world.things.find(t => t.id === "player")!.tags.includes("bound")) throw new Error("Free yourself before travelling.");
  if (connection.door && !world.things.find(t=>t.id===connection.door)?.tags.includes("open")) throw new Error(connection.optional ? "Open the supply hatch before visiting the alcove." : world.room===5 ? "Lift the inside latch before returning to Kevin’s stores." : "Open this room’s onward gate before travelling.");
  if(deeperJourney(world)&&world.room===6&&destination===8&&!worksPassable(world)&&!world.attachments.some(a=>a.target==='works-exit'&&a.mode==='brace'))throw new Error('The water has risen across the works exit. Hold or brace the sluice, or secure a safety line before crossing.');
  if(deeperJourney(world)&&world.room===8&&[4,9,10].includes(destination)&&!liftReady(world))throw new Error('The old lift has no power. Repair the winch or restore water power before travelling to the surface.');
  checkCompanyTravel(travelling);
  validateSwordEscortTravel(travelling,destination);
  const next = travelling, changes: string[] = [...discoveryChanges];
  if (world.room === 0 && destination === 1) {
    for (const a of next.agreements.filter(a => a.status === "active" && a.condition === "return-key")) {
      const key = next.things.find(t => t.id === "key");
      settle(next, a, key?.place === "gary" && !key.tags.includes("broken") ? "kept" : "broken", changes);
    }
  }
  const belongings = here(travelling).filter(t => t.kind === "object" && carried(t) && (t.place !== "milo" || !travelsAlone(travelling)));
  if(world.miloWaiting) changes.push(`${waitingMessage(world)} He and his belongings stay behind.`);
  changes.push(belongings.length ? `You bring: ${belongings.map(t => t.name).join(", ")}.` : "You bring no loose belongings.");
  const left = here(world).filter(t => t.kind === "object" && t.tags.includes("portable") && !carried(t) && !npcHolder(t.place));
  if (left.length) changes.push(`Left in ${roomDefinition(world.room).name}: ${left.map(t => t.name).join(", ")}. ${destination === ROOMS.length ? "They remain behind when you escape." : "You can return for them."}`);
  if (destination === ROOMS.length) { next.won = true; return { world: next, changes }; }
  next.room = destination; next.visited = [...new Set([...next.visited, destination])]; next.lastSound = null;
  delete next.navigation;
  here(next).filter(t => t.id === "player" || t.id === "milo" && !travelsAlone(travelling)).forEach(t => { t.place = "entry"; });
  changes.push(`${travelsAlone(travelling) ? "You enter" : "You and Milo enter"} ${roomDefinition(destination).name}. ${world.miloWaiting ? currentGoal(next) : roomDefinition(destination).goal}`);
  if (next.agreements.some(a => a.status === "active")) changes.push("Your outstanding promises still apply in this room.");
  if (next.reports.some(r => r.status === "pending")) changes.push("A witness report is still on its way. Travelling does not erase it.");
  return { world: next, changes };
}
function observe(before: World, next: World, proposal: Proposal, success: boolean) {
  if ((!success && !proposal.effects.some(isAttack)) || before.room !== 2 || proposal.effects.some(e => e.kind === "travel")) return;
  const observations: Array<{ kind: Report["kind"]; detail: string }> = [];
  for (const [i, e] of proposal.effects.entries()) {
    // Earlier effects in the same attempt can change what the witness sees.
    if (!success && !isAttack(e)) continue;
    const at = !success || i === 0 ? before : applyEffects(before, { ...proposal, effects: proposal.effects.slice(0, i) }).world;
    const witness = at.things.find(t => t.id === "witness")!, conduit = at.things.find(t => t.id === "conduit")!;
    if (subdued(at, "witness") || witness.tags.some(t => ["friendly", "bound", "distracted"].includes(t)) || !conduit.tags.includes("open") || conduit.tags.includes("broken")) continue;
    const visible = !roomConditions(at).dark && !roomConditions(at).smoke && !screened(at);
    if (fireThrow(at,e)) observations.push({kind:"fire",detail:"You threw a flaming torch. Echo can prepare to avoid catching fire."});
    if (visible && isAttack(e)) observations.push({ kind: "violence", detail: "You attacked someone. Echo can prepare for your strikes and disarms." });
    else if (e.kind === "tag" && e.tag === "burning" && e.enabled) observations.push({ kind: "fire", detail: `You lit ${here(before).find(t => t.id === e.target)?.name ?? "a material"}.` });
    else if (visible && isConstruction(e)) observations.push({ kind: "construction", detail: `You built ${e.name}.` });
    else if (visible && e.kind === "tag" && e.tag === "bound" && e.enabled) observations.push({ kind: "restraint", detail: "You used restraints on someone." });
    else if (visible && e.kind === "move" && npcHolder(here(at).find(t => t.id === e.target)?.place ?? "") && e.place === "player") {
      const item = getHere(at, e.target), owner = getHere(at, item.place);
      if (!owner.tags.includes("friendly")) observations.push({ kind: "theft", detail: `You took ${item.name}.` });
    }
  }
  for (const o of observations) if (!next.reports.some(r => r.madeAt === next.turn && r.kind === o.kind)) next.reports.push({ ...o, id: `report-${next.turn}-${o.kind}`, madeAt: next.turn, dueAt: next.turn + 2, status: "pending", ...(reportRules(next) ? { physical: true as const } : {}) });
}
function sendReports(world: World, changes: string[]) {
  const witness = world.things.find(t => t.id === "witness")!, conduit = world.things.find(t => t.id === "conduit")!;
  const stopped = subdued(world, "witness") || !conduit.tags.includes("open") || conduit.tags.includes("broken") || witness.tags.some(t => ["bound", "friendly"].includes(t));
  for (const report of world.reports.filter(r => r.status === "pending" && !r.physical)) {
    if (stopped) { report.status = "stopped"; changes.push(`Report stopped before reaching Echo: ${report.detail}`); }
    else if (world.turn >= report.dueAt && !witness.tags.includes("distracted")) { report.status = "sent"; changes.push(`Echo received a report: ${report.detail}`); }
    else if (world.turn === report.madeAt) changes.push(`The Witness queues a report: ${report.detail} It can reach Echo after two further turns. Closing the conduit can still stop it.`);
  }
}
/** Only current-room objects are actionable. Earlier outcomes/obligations remain explicit context. */
export function aiContext(world: World) {
  const currentIdeas=chapterStartingIdeas(world);
  const observedWorld={...world};if(!echoReserveKnown(world))delete observedWorld.echoReserve;
  return { ...observedWorld, ...(world.discovery?{discoveryRules:discoveryContext(world)}:{}), ...(world.campaign?{campaignRules:campaignContext(world)}:{}), ...(echoReserveKnown(world)?{echoReserveRules:echoReserveView(world)}:{}), swordRules:swordCustodyContext(world), openingRules:openingContext(world), miloDeparture:miloHomeContext(world), thudDeparture:thudHomeContext(world), npcOperations:operationContext(world), ...(contactRules(world) ? { contactRules: contactContext(world) } : {}), livingRules: livingContext(world), deepRules:deepContext(world), heartRules:heartContext(world), npcMotives: npcMotives(world), combatRules: combatContext(world), things: here(world).map(t => ({...t, name:characterName(t), description:restraintDescription(world,t) ?? reportDescription(world,t.id) ?? chapterDescription(world,t) ?? t.description})), attachments: world.attachments.filter(a => here(world).some(t => t.id === a.target)), currentRoom: { index: world.room, ...roomDisplayDefinition(world.room), ...(currentIdeas ? {example:currentIdeas[0]} : {}), ...(chapterRoomStory(world) ? {story:chapterRoomStory(world),goal:currentGoal(world)} : {}), ...(reportRules(world) && world.room === 2 ? {story:reportIntroduction} : {}), ...(deeperJourney(world) && world.room === 3 ? {story:DEEP_ECHO_STORY} : {}), ...(travelsAlone(world) ? {goal:currentGoal(world)} : {}) }, connections: world.scenario ? { routes: roomConnections(world).map(c=>({...c,name:c.destination===4?"the surface":roomDefinition(c.destination).name})), previous: deeperJourney(world)?null:world.room===5?1:world.room>0?world.room-1:null, next: deeperJourney(world)?null:world.room===5?null:world.room+1 } : { previous: world.room > 0 ? world.room - 1 : null, next: world.room + 1 }, echoKnowledge: echoKnowledge(world), roomConditions: roomConditions(world) };
}

/** Each physical step takes time. One conversational exchange is one step.
 * Successful earlier steps persist when a later step encounters a complication. */
function resolveLivingSequence(world: World, p: Proposal, roll: number): Resolution {
  const departure=departureParts(world,p);
  if(departure) {
    const prepared=resolveLivingSequence(world,departure.preparation,roll);
    let next=prepared.world,success=prepared.success;
    const changes=[...prepared.changes],segments=[...(prepared.segments??[])];
    if(success&&!journeyLost(next)&&!next.won) {
      try {
        const effects=applyEffects(next,departure.travel);
        const reachWorld=next.discovery?clone(next):next;
        if (reachWorld.discovery) prepareDiscoveryTravel(reachWorld,Number(departure.travel.effects[0].target),[]);
        validateDepartureReach(reachWorld,departure.travel);
        const prior=next,result=outcome(prior,departure.travel,true,undefined,effects);
        next=result.world;changes.push(...result.changes);segments.push({before:prior,proposal:departure.travel,result:{...result,success:true}});
      } catch(error) {success=false;changes.push(`The remaining plan stops: ${error instanceof Error?error.message:"the passage is blocked"}`);}
    } else success=false;
    next.memories=[...world.memories,`Turn ${next.turn}, ${roomDefinition(world.room).name}. ${p.understanding} ${success?"Succeeded":"Partly completed or interrupted"}. ${changes.join(" ")}`].slice(-20);
    return {world:next,success,changes,segments};
  }
  const notesOnly=p.effects.every(e=>e.kind==="remember"||e.kind==="forget"||e.kind==="reflect"||e.kind==="read");
  if(notesOnly){const r=applyEffects(world,p);return {...r,success:true};}
  const units: Effect[][]=[];
  const sequence=livingSequenceOrder(world,p);
  const ordered=sequence.ordered, sequencedOperation=sequence.sequencedOperation || !!world.discovery && p.effects.filter(e=>e.kind==="operate").length>1 && p.effects.some(e=>isDiscoveryOperation(world,e));
  for(const e of ordered){if(e.kind==="say"&&(units.at(-1)?.every(x=>x.kind==="say")||sequencedOperation&&units.at(-1)?.some(x=>x.kind==="operate")||units.at(-1)?.some(e=>isGateToll(e)||isSwordCustodyEffect(e))))units.at(-1)!.push(e);else units.push([e]);}
  const companyUpgrade=following(world) && !world.company?.beforeInteraction && units[0]?.length === 1 && units[0][0].kind === "help" && units[0][0].name === "alongside" && units.length > 1;
  if(p.effects.some(e=>isGateToll(e)||isSwordCustodyEffect(e))&&p.effects.every(e=>isGateToll(e)||isSwordCustodyEffect(e)||e.kind==="say"))units.splice(0,units.length,p.effects);
  // Combat dialogue and the maneuver belong to the same exchange.
  const linked = hasCraftReferences(p), crafted: string[] = [];
  // Incidental gathering/building must not redefine "between me and the guard".
  // An explicit move by the player establishes a new anchor for later steps.
  let requestedPlayer = linked ? roomLayout(world).pointFor("player") : undefined;
  if(atomicSequence(p,sequencedOperation))units.splice(0,units.length,p.effects);
  let next=clone(world), all=true;const changes:string[]=[],segments:NonNullable<Resolution["segments"]>=[];
  for(const [i,rawEffects] of units.entries()) {
    let effects = rawEffects;
    try { if (linked) effects = rawEffects.map(e => bindCraftEffect(next, e, crafted)); }
    catch (error) { changes.push(`The remaining plan stops: ${error instanceof Error ? error.message : "the construction is unavailable"}`); all=false; break; }
    let risk=p.risk;
    const e=effects[0], t=next.things.find(t=>t.id===e.target);
    if(!(e.kind==="move" && t && openingTakeRisk(next,t,e.place) && openingTakeRisk(next,t,e.place)!=="safe") && !(currentRules(next) && physicalRisk(next,effects)!=="safe") && (i>0 || !p.agreements.length && p.garyDecision==="none")&&!effects.some(x=>["strike","disarm","throw","climb","trigger","promise"].includes(x.kind)) && (effects.every(x=>x.kind==="say")||e.kind==="move"&&t?.kind==="object"&&(["player","milo","table","entry","gate"].includes(t.place)||(openingItemPermission(next,t) ?? next.things.find(n=>n.id===t.place)?.tags.includes("friendly"))||t.id==="key"&&next.garyPermission)||e.kind==="unshackle"&&e.materials[0]==="key"||e.kind==="tag"&&e.target==="milo"&&e.tag==="bound"&&!e.enabled||e.kind==="tag"&&e.target===roomDefinition(next.room).door&&e.tag==="open"&&e.enabled&&(!watcher(next)||swordPassageConsent(next,watcher(next)!.id)||(openingGateConsent(next,watcher(next)!) ?? watcher(next)!.tags.some(t=>["friendly","bound","distracted"].includes(t)))||next.room===0&&next.garyPermission)))risk="safe";
    const unit:Proposal={...p,risk,effects,agreements:i===0?p.agreements:[],garyDecision:i===0?p.garyDecision:"none"};
    if (units.length>1 && (e.kind === "sword" && !isSwordCustodyEffect(e) || isSwordEscortEffect(e) || e.kind === "help" && e.name === "alongside")) unit.risk="safe";
    if (effects.some(isNpcUnshackle) && next.garyPermission) unit.risk="safe";
    if(sequencedOperation && e.kind==="operate") {
      // Earlier negotiation risk must not reroll cooperation already won.
      // Only new compound operations use this; old single exchanges replay unchanged.
      const discoveryReturnRisk=discoveryJourneyReturnStepRisk(next,p,e);
      if(discoveryReturnRisk)unit.risk=discoveryReturnRisk;
      else {
        try { validateOperation(next,e,{...unit,risk:"safe"});unit.risk="safe"; }
        catch { /* Keep the requested risk when actual consent or another prerequisite is missing. */ }
      }
    }
    let prepared: ReturnType<typeof applyEffects>;
    try { prepared=applyEffects(next,unit,requestedPlayer); } catch(error) { changes.push(`The remaining plan stops: ${error instanceof Error?error.message:"the room has changed"}`);all=false;break; }
    const draw=roll===0?0:roll===99?99:(roll+i*37)%100,threshold=chance(next,unit),success=draw<threshold;
    const prior=next,r=companyUpgrade&&i===0 ? prepared : outcome(prior,unit,success,requestedPlayer,success?prepared:undefined);segments.push({before:prior,proposal:unit,result:{...r,success,check:{risk:unit.risk,threshold,draw}}});next=r.world;changes.push(...r.changes);
    if(!success){
      if (linked && rawEffects.some(e => [e.target,...e.materials].some(id => id.startsWith("$")))) {
        const item = next.things.find(t => t.id === effects[0].target);
        if (item && ["place","trigger","sound"].includes(effects[0].kind)) {
          const where = item.place === "player" ? "in your satchel" : item.place === "milo" ? "with Milo" : item.position ? "where you placed it" : "in the room";
          const missed = effects[0].kind === "place" ? "Placing it failed" : "It did not sound";
          const line = `${item.name} remains ${where}. ${missed}; later steps did not run.`;
          changes.push(line);r.changes.push(line);
        }
      }
      all=false;break;
    }
    if (linked && effects.some(e => e.kind === "move" && e.target === "player")) requestedPlayer = roomLayout(next).pointFor("player");
    if (linked && effects.some(e => isConstruction(e))) {
      const made = next.things.find(t => !prior.things.some(old => old.id === t.id));
      if (!made) { changes.push("The remaining plan stops: the construction was not completed."); all=false; break; }
      crafted.push(made.id);
    }
    if(next.won||journeyLost(next))break;
  }
  next.memories=[...world.memories,`Turn ${next.turn}, ${roomDefinition(world.room).name}. ${p.understanding} ${all?"Succeeded":"Partly completed or interrupted"}. ${changes.join(" ")}`].slice(-20);
  if(!contactRules(world) && world.actors){if(world.room!==next.room)delete next.actors;else next.actors=Object.fromEntries(Object.entries(world.actors).filter(([id])=>world.things.find(t=>t.id===id)?.place===next.things.find(t=>t.id===id)?.place));}
  return {world:next,changes,success:all,segments};
}
