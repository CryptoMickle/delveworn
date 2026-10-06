import { isDiscoveryOperation } from "./discovery-rules";
import { isNpcUnshackle, GARY_RELEASE_REFUSAL } from "./npc-unshackle";
import { campaignRoomStory } from './campaign-story';
import { travelsAlone, waitingMessage } from "./milo-wait";
import { chainToolName, openingUnshackleFailureText } from "./unshackle";
import { burningPerson } from "./projectiles";
import { isConstruction } from "./construction";
import { isGiftAgreement } from "./item-agreements";
/** Visual receipts of a resolved turn. Never used for previews or to change the simulation. */
import { vitality } from "./combat";
import { here, type Effect, type Proposal, type Tag, type Thing, type World } from "./engine";
import { roomLayout, sceneLocation, shortName, type Point } from "./scene-layout";
import { roomDefinition } from "./rooms";
import { walkDuration } from "./navigation";
import { reportRules, reportIntroduction } from "./report-delivery";

/** Animation evidence captured from a committed effect, never an instruction
 * to the engine. Materials are independent snapshots, including used-up parts. */
export type RoomInteraction = {
  kind: "conversation" | "handover" | "contact" | "tool" | "craft" | "repair" | "pour" | "smother" | "wrap" | "gate" | "place" | "consume" | "read";
  actor: string; target: string; partner?: string; materials?: Thing[]; gesture?: string;
  /** Refreshed after checked approaches, at the moment this receipt is shown. */
  from?: Point; to?: Point;
};
export type RoomBeat = {
  kind: "strike" | "throw" | "approach" | "sound" | "speech" | "transfer" | "move" | "craft" | "damage" | "free" | "bound" | "wet" | "open" | "closed" | "dark" | "fire" | "quiet" | "friendly" | "distracted" | "broken" | "disguised" | "report" | "miss" | "notice" | "interrupted";
  target: string; name: string; text: string; point: Point; from?: Point; item?: Thing;
  route?: Point[]; rider?: string; frame?: World; face?: Record<string, Point>;
  /** Presentation evidence only. A swing is distinct from damage actually dealt. */
  source?: string; weapon?: string; cause?: "melee" | "throw" | "fire" | "other";
  condition?: { tag: Tag; enabled: boolean };
  /** Presentation only: an ingredient pickup on the way to the real action. */
  preparation?: boolean;
  interaction?: RoomInteraction;
};
export type RoomTurn = { id: string; room: number; turn: number; beats: RoomBeat[]; interruption?: string; positions?: Record<string, Point> };
export function roomTurn(before: World, proposal: Proposal, outcome: { world: World; changes: string[]; success: boolean }): RoomTurn {
  const after = outcome.world, oldLayout = roomLayout(before), layout = roomLayout(after), room = roomDefinition(after.room);
  const beats: RoomBeat[] = [], visible = here(after), earlier = here(before);
  const add = (kind: RoomBeat["kind"], id: string, text: string, item?: Thing, from?: Point) => {
    const thing = visible.find(t => t.id === id) ?? earlier.find(t => t.id === id);
    const target = visible.some(t => t.id === id) ? id : before.room === after.room && thing ? id : "player";
    beats.push({ kind, target, name: thing ? shortName(thing) : "The room", text, item, from,
      point: visible.some(t => t.id === id) ? layout.pointFor(id) : before.room === after.room && thing ? oldLayout.pointFor(id) : layout.pointFor("player") });
  };
  if (before.room !== after.room || after.won) {
    add("notice", "player", after.won ? after.miloWaiting ? `You reach the surface alone. ${waitingMessage(after)}` : after.miloHome ? "You reach the surface. Milo is already safe at home." : "You and Milo reach the surface." : `${travelsAlone(after) ? "You enter" : "You and Milo enter"} ${room.name}. ${campaignRoomStory(after) ?? (reportRules(after)&&after.room===2?reportIntroduction:room.story)}`);
  } else {
    // Only dialogue accepted by the engine can appear above a speaker.
    for (const e of proposal.effects) {
      const t = earlier.find(t => t.id === e.target);
      if (["strike", "disarm"].includes(e.kind) && t && after.turn > before.turn) {
        const weapon = e.materials[0] ?? "equipped-sword", item = earlier.find(thing => thing.id === weapon);
        add("strike", t.id, e.kind === "disarm" ? `You try to disarm ${t.name}.` : `You swing at ${t.name}.`, item, oldLayout.pointFor("player"));
        Object.assign(beats.at(-1)!, { source: "player", weapon, cause: "melee" });
      }
      if (e.kind === "throw") { const item=visible.find(t=>t.id===e.materials[0]); if(item?.position) add("throw",item.id,`${item.name} ${outcome.success ? "hits" : "misses"} ${t?.name ?? "the target"}.`,item); }
      if (e.kind === "help" && t && e.target === "milo" && outcome.success) add("notice", "milo", outcome.changes.find(line => ["follow","alongside"].includes(e.name) ? line.startsWith("Milo is following") : (e.name === "stay" || e.name === "wait-here") ? line.startsWith("Milo is waiting") : e.name !== "cancel" ? line.startsWith("Milo agrees") : line.startsWith("Milo stops") || line.startsWith("Milo lets go")) ?? "Milo heard your request.");
      if (e.kind === "agreement" && t && outcome.success) add("notice", t.id, outcome.changes.find(line => line.includes(e.name === "handover" ? "hands you" : e.name === "return-held" ? "returns" : isGiftAgreement(e) || e.name === "trade" ? "yours to keep" : "releases you")) ?? "The agreement changed.");
      if (e.kind === "contact" && t && outcome.success) add("notice", t.id, outcome.changes.find(line => line.startsWith("You ")) ?? "Within reach");
      if (!proposal.effects.some(x=>x.kind==="operate") && e.kind === "say" && t && outcome.changes.includes(`${t.name}: “${e.text}”`)) add("speech", t.id, e.text);
      if (e.kind === "reflect" && outcome.changes.includes(`Tilly: “${e.text.trim()}”`)) { add("speech","player",e.text.trim());beats.at(-1)!.name="Tilly"; }
      if ((e.kind === "sound" || e.kind === "trigger") && t && after.lastSound?.source === t.id && after.lastSound.turn === after.turn) add("sound",t.id,`${t.name} rings.`);
      if ((before.living?.rules ?? 0) >= 7 && outcome.success && t && ["connect", "brace"].includes(e.kind)) {
        const material = visible.find(item => item.id === e.materials[0]);
        if (material) add("notice", t.id, `${material.name} ${e.kind === "connect" ? "connected to" : "supports"} ${t.name}.`);
      }
    }
    if (!outcome.success) {
      const operation=proposal.effects.find(e=>e.kind==="operate");
      const release = proposal.effects.find(e => e.kind === "unshackle");
      const failure = release ? openingUnshackleFailureText(before, release) : undefined;
      add("miss", (operation && isDiscoveryOperation(before, operation) ? operation.target : operation?.name) ?? proposal.effects.find(e => e.target && e.kind !== "say")?.target ?? "player", operation ? isDiscoveryOperation(before, operation) ? outcome.changes[0] ?? "The attempt failed. Time still passed." : isNpcUnshackle(operation) ? GARY_RELEASE_REFUSAL : "The request was refused." : failure && outcome.changes.includes(failure) ? failure : "This step failed. Time still passed.");
    }
    const targetOrder = [...new Set(proposal.effects.filter(e => e.kind !== "say").map(e => e.target))];
    const order = (t: Thing) => targetOrder.includes(t.id) ? targetOrder.indexOf(t.id) : targetOrder.length;
    for (const t of [...visible].sort((a, b) => order(a) - order(b))) {
      const old = earlier.find(o => o.id === t.id);
      if (!old) { if (t.id.startsWith("made-")) add("craft", t.id, `${t.name} made · ${sceneLocation(after, t)}`, t); continue; }
      if (t.kind === "person") {
        const lost = vitality(before, t.id).health - vitality(after, t.id).health;
        if (burningPerson(before,t.id) !== burningPerson(after,t.id)) add(burningPerson(after,t.id) ? "fire" : "notice",t.id,burningPerson(after,t.id) ? "Caught fire · water can put it out" : "Flames out · injuries remain");
        if (lost > 0) {
          const attack = outcome.success ? proposal.effects.find(e => e.target === t.id && ["strike", "throw"].includes(e.kind)) : undefined;
          const retaliation = t.id === "player" ? visible.find(enemy => enemy.kind === "person" && outcome.changes.some(line => line.startsWith(`${enemy.name} hits back for `))) : undefined;
          const cause: RoomBeat["cause"] = attack?.kind === "strike" || retaliation ? "melee" : attack?.kind === "throw" ? "throw" : outcome.changes.some(line => line.startsWith(`Fire burns ${t.name} for `)) ? "fire" : "other";
          const weapon = attack ? attack.materials[0] ?? "equipped-sword" : undefined;
          add("damage", t.id, `−${lost} health · ${vitality(after, t.id).health}/${vitality(after, t.id).max} left`, weapon ? earlier.find(thing => thing.id === weapon) : undefined);
          Object.assign(beats.at(-1)!, { cause, ...(attack || retaliation ? { source: attack ? "player" : retaliation!.id } : {}), ...(weapon ? { weapon } : {}) });
        }
        if (!before.combat?.disarmed.includes(t.id) && after.combat?.disarmed.includes(t.id)) add("notice", t.id, "Disarmed");
        if (before.combat?.disarmed.includes(t.id) && !after.combat?.disarmed.includes(t.id)) add("notice", t.id, "Rearmed · weapon ready");
        if (!before.combat?.surrendered.includes(t.id) && after.combat?.surrendered.includes(t.id)) add("notice", t.id, "Yields the fight");
      }
      if (!proposal.effects.some(e=>e.kind === "throw" && e.materials[0] === t.id) && (old.place !== t.place || t.kind === "object" && JSON.stringify(old.position)!==JSON.stringify(t.position))) add(t.kind === "person" ? "move" : "transfer", t.id, `${t.name} · ${sceneLocation(after, t)}`, t.kind === "object" ? t : undefined, oldLayout.pointFor(t.id));
      const changes: Array<["bound" | "wet" | "open" | "burning" | "quiet" | "friendly" | "distracted" | "broken" | "disguised", RoomBeat["kind"], string, RoomBeat["kind"], string]> = [
        ["bound", "bound", "Bound", "free", "Freed"], ["wet", "wet", "Soaked", "notice", "No longer wet"],
        ["open", "open", "Opened", "closed", "Closed"], ["burning", "fire", "Alight", "dark", "Flame out"],
        ["quiet", "quiet", t.kind === "person" ? "Keeping quiet" : "Muffled", "notice", t.kind === "person" ? "Can be heard" : "Unwrapped"], ["friendly", "friendly", "Willing to help", "notice", "No longer helping"],
        ["distracted", "distracted", "Distracted", "notice", "Watching again"], ["broken", "broken", "Broken", "notice", "Repaired"],
        ["disguised", "disguised", "Disguised", "notice", "Disguise removed"],
      ];
      for (const [tag, gained, label, removed, undo] of changes) if (old.tags.includes(tag) !== t.tags.includes(tag) && !(tag === "open" && t.id === room.door && outcome.changes.some(line => line.includes("shuts the unbraced gate.")))) {
        const chosen = tag === "bound" && !t.tags.includes(tag) && outcome.success ? proposal.effects.find(e => e.kind === "unshackle" && e.target === t.id)?.materials[0] : undefined;
        const service = tag === "bound" && !t.tags.includes(tag) && outcome.success ? proposal.effects.find(e => e.target === t.id && isNpcUnshackle(e)) : undefined;
        const tool = chosen ? chainToolName(before, chosen) : undefined;
        const operation=tag==="open"&&outcome.success ? proposal.effects.find(e=>e.kind==="operate"&&e.target===t.id) : undefined;
        add(t.tags.includes(tag) ? gained : removed, t.id, service ? "Gary unlocks Milo’s chain · Iron key" : operation ? isDiscoveryOperation(before, operation) ? `${t.name} ${t.tags.includes("open") ? "opens" : "closes"}.` : `${earlier.find(person=>person.id===operation.name)?.name ?? "You"} ${operation.enabled?"opened":"closed"} the gate` : tool ? `${t.id === "thud" ? "Clasp forced open" : chosen === "key" ? "Unlocked" : "Chain forced open"} · ${tool}` : t.tags.includes(tag) ? label : tag === "broken" && outcome.success && proposal.effects.some(e=>(e.kind==="fit-repair"||e.kind==="assist-repair")&&e.target===t.id) ? outcome.changes.find(line=>line.startsWith("You fit ")) ?? undo : undo);
        if ((before.living?.rules ?? 0) >= 7) beats.at(-1)!.condition = { tag, enabled: t.tags.includes(tag) };
      }
    }
    if(proposal.effects.some(e=>e.kind==="operate")) for(const e of proposal.effects) {
      const t=earlier.find(t=>t.id===e.target);
      if(e.kind==="say"&&t&&outcome.changes.includes(`${t.name}: “${e.text}”`)) add("speech",t.id,e.text);
    }
    for (const old of earlier.filter(t => t.kind === "object" && !visible.some(next => next.id === t.id))) {
      if (!proposal.effects.some(e => isConstruction(e) && e.materials.includes(old.id))) add("notice", old.id, `${old.name} used up`, old);
    }
    if (!before.garyPermission && after.garyPermission) add("friendly", "gary", "Gary agrees to help");
    if (before.garyPermission && !after.garyPermission) add("notice", "gary", "Gary withdraws his help");
    if (outcome.changes.some(line => line.includes("shuts the unbraced gate."))) add("closed", room.door, "The guard shuts the gate again");
  }
  if(before.company && before.company.status !== "ended" && after.company?.status === "ended" && !proposal.effects.some(e=>e.kind === "help")) add("notice","milo",after.company.message);
  if(before.helper && ["working","blocked"].includes(before.helper.status) && after.helper?.status === "cancelled" && !proposal.effects.some(e=>e.kind==="help")) add("notice", "milo", after.helper.message);
  for (const report of after.reports) {
    const previous = before.reports.find(r => r.id === report.id);
    if (previous?.status === report.status) continue;
    add("report", report.physical && report.status === "pending" ? "witness" : "conduit", report.status === "sent" ? "Report reached Echo" : report.status === "stopped" ? "Report stopped" : report.physical ? "The Witness records a report · not delivered" : "Witness report queued · 2 turns");
  }
  if ((after.living?.rules ?? 0) >= 6) for (const line of outcome.changes.filter(text => text.endsWith("No blow lands."))) {
    const enemy = visible.find(t => t.kind === "person" && line.startsWith(`${t.name} cannot reach`));
    if (enemy) add("notice", enemy.id, line);
  }
  // These uses can complete without a changed tag (for example attaching a
  // support to an already open gate). Show their actual receipt, not a fallback
  // caption about an earlier pickup. A successful no-op has no work animation.
  if (before.room === after.room && outcome.success) for (const e of proposal.effects) {
    const target = earlier.find(t => t.id === e.target);
    if (!target || !["read", "brace", "connect", "detach", "rest"].includes(e.kind)) continue;
    const attached = [...after.attachments, ...(after.living?.links ?? [])].some(link => link.target === e.target && e.materials.includes(link.material)
      && ![...before.attachments, ...(before.living?.links ?? [])].some(old => old.target === link.target && old.material === link.material));
    const detached = [...before.attachments, ...(before.living?.links ?? [])].some(link => link.material === e.target
      && ![...after.attachments, ...(after.living?.links ?? [])].some(next => next.target === link.target && next.material === link.material));
    const healed = e.kind === "rest" && vitality(after, "player").health > vitality(before, "player").health;
    if (!(e.kind === "read" && outcome.changes.length || attached || detached || healed)) continue;
    if (beats.some(beat => beat.target === e.target && beat.kind === "notice")) continue;
    const material = e.materials.map(id => earlier.find(t => t.id === id)?.name).filter(Boolean);
    const receipt = outcome.changes.find(line => line.includes(target.name) && (e.kind !== "detach" || /releas|detach|untie|unwrap/i.test(line)))
      ?? (e.kind === "detach" ? "The material is released from its current use." : material.length ? `${material.join(" + ")} used at ${target.name}.` : outcome.changes[0]);
    if (receipt) add("notice", target.id, receipt, e.kind === "read" ? target : undefined);
  }
  // Discovery operations can change a river side, riding or consent without
  // changing an object's tag. Keep a receipt at the actual object, including
  // a wrong password that genuinely leaves its chest closed.
  if (before.room === after.room && outcome.success && after.discovery) for (const e of proposal.effects.filter(e=>isDiscoveryOperation(before,e))) {
    const prefixes: Record<string, readonly string[]> = {
      "password-chest": ["The speaking lock", "The lock accepts", "The tool breaks"],
      "discovery-wall": ["The hammer or lever", "You find a foothold", "You secure the line"],
      "discovery-face": ["The line secures", "The tool lifts"],
      "hidden-court-door": ["You press the seam"],
      "safari-river": ["You return across", "While the crocodile", ...e.materials.map(id=>earlier.find(t=>t.id===id)?.name ?? "")],
      "safari-crocodile": ["You throw the actual food"],
      "safari-wildebeest": ["You offer the actual food", "The settled wildebeest", "You step down"],
      "court-charter": ["King Aldren accepts", "Queen Iona accepts"],
      "court-crown": ["The court recognises", "You take the actual crown"],
    };
    const receipt=outcome.changes.find(line=>(prefixes[e.target]??[]).some(prefix=>prefix && line.startsWith(prefix)));
    if(receipt && !beats.some(b=>b.target===e.target && b.text===receipt)) add("notice",e.target,receipt);
  }
  if (before.discovery?.crocodilesDistracted && after.discovery && !after.discovery.crocodilesDistracted) {
    const text=outcome.changes.find(line=>line.startsWith("The crocodiles finish"));
    if(text) add("notice","safari-crocodile",text);
  }
  if (!beats.length) add("notice", "player", outcome.changes[0] ?? "One turn passes.");
  for (const beat of beats) beat.interaction = receiptInteraction(before, proposal, outcome, beat, beats);
  return { id: `${after.runId}:${after.turn}`, room: after.room, turn: after.turn, beats };
}
/** Attribute only an accepted line or a physical difference that is already
 * in the receipt. In particular, a refused proposal is not a completed use. */
function receiptInteraction(before: World, proposal: Proposal, outcome: { world: World; changes: string[]; success: boolean }, beat: RoomBeat, beats: RoomBeat[]): RoomInteraction | undefined {
  const after = outcome.world, local = (w: World, id: string) => here(w).find(t => t.id === id);
  const snapshots = (ids: string[]) => ids.map(id => local(before, id) ?? local(after, id)).filter((t): t is Thing => !!t).map(t => structuredClone(t));
  if (beat.kind === "speech" && beat.name !== "Tilly") {
    const partner = beat.target === "player" ? proposal.effects.find(e => e.kind === "say" && e.target !== "player" && local(before, e.target)?.kind === "person")?.target : "player";
    return {kind:"conversation",actor:beat.target,target:partner ?? beat.target,...(partner ? {partner} : {}),gesture:/\b(?:shout|yell|call across|from across)\b/i.test(proposal.understanding) ? "call" : "talk"};
  }
  if (beat.kind === "transfer") {
    const old = local(before, beat.target), next = local(after, beat.target), giver = old && local(before, old.place), receiver = next && local(after, next.place);
    const actor = giver?.kind === "person" ? giver.id : receiver?.kind === "person" ? receiver.id : "player";
    // A resolved theft has a physical source but no willing offering gesture.
    // Risk alone is not evidence: a negotiated gift can also be bold.
    const taken = giver?.kind === "person" && receiver?.kind === "person" && receiver.id !== giver.id
      && outcome.changes.includes(`You take ${old!.name} without permission. Ownership does not change.`);
    return {kind:receiver?.kind === "person" ? "handover" : "place",actor,target:beat.target,
      ...(giver?.kind === "person" && receiver?.kind === "person" && receiver.id !== actor ? {partner:receiver.id} : {}),
      materials:snapshots([beat.target]),gesture:taken ? "take" : giver?.kind === "person" ? receiver?.kind === "person" ? "give" : "place" : "pickup"};
  }
  // This physical reaction remains true even when the player's attempt failed.
  if (beat.kind === "closed" && beat.text === "The guard shuts the gate again" && roomDefinition(before.room).watcher)
    return {kind:"gate",actor:roomDefinition(before.room).watcher!,target:beat.target,gesture:"close"};
  if (!outcome.success || ["approach", "move", "damage", "miss", "interrupted", "report", "strike", "throw"].includes(beat.kind)) return;
  const effect = proposal.effects.find(e => {
    if (beat.kind === "craft") return isConstruction(e) && e.name.trim() === beat.item?.name;
    if (e.target !== beat.target) return false;
    if (e.kind === "contact") return beat.kind === "notice" && beat.text.startsWith("You ") && beat.text.endsWith(`${local(before,e.target)?.name}.`);
    if (e.kind === "pour") {
      // A single measure may produce wet, flame-out and injury receipts. Show
      // its one physical use once; later condition receipts are consequences.
      const pour = beats.find(b=>b.target === e.target && b.kind === "wet") ?? beats.find(b=>b.target === e.target && b.kind === "dark") ?? beats.find(b=>b.target === e.target && b.kind === "notice");
      return beat === pour;
    }
    if (e.kind === "smother") return beat.kind === "dark";
    if (e.kind === "muffle") return beat.kind === "quiet";
    if (["repair", "fit-repair", "assist-repair"].includes(e.kind)) return beat.kind === "notice" && local(before, e.target)?.tags.includes("broken") && !local(after, e.target)?.tags.includes("broken");
    if (e.kind === "unshackle" || isNpcUnshackle(e)) return beat.kind === "free";
    if (e.kind === "operate") return beat.kind === "open" || beat.kind === "closed" || isDiscoveryOperation(before, e) && ["notice", "broken", "friendly", "distracted"].includes(beat.kind);
    if (e.kind === "tag" && e.tag === "quiet" && local(before,e.target)?.kind === "person") return false;
    if (e.kind === "tag") return (beat.condition ? beat.condition.tag === e.tag && beat.condition.enabled === e.enabled : ({bound:["bound","free"],open:["open","closed"],burning:["fire","dark"],quiet:["quiet"],broken:["broken"],disguised:["disguised"]} as Partial<Record<Tag,string[]>>)[e.tag]?.includes(beat.kind));
    return ["brace", "connect", "detach", "consume", "read", "rest"].includes(e.kind) && beat.kind === "notice" || e.kind === "sound" && beat.kind === "sound";
  });
  if (!effect) return;
  const e: Effect = effect;
  let kind: RoomInteraction["kind"] = "tool";
  if (e.kind === "contact") kind = "contact";
  else if (isConstruction(e)) kind = "craft";
  else if (["repair", "fit-repair", "assist-repair"].includes(e.kind)) kind = "repair";
  else if (e.kind === "pour" || e.kind === "smother" || e.kind === "consume" || e.kind === "read") kind = e.kind;
  else if (e.kind === "muffle" || e.kind === "tag" && ["bound", "disguised"].includes(e.tag) && e.enabled) kind = "wrap";
  else if (e.kind === "rest") kind = "contact";
  else if (isDiscoveryOperation(before,e) && e.target === "court-charter") kind = "conversation";
  else if (isDiscoveryOperation(before,e) && e.target === "safari-wildebeest" && ["ride","dismount"].includes(e.name)) kind = "contact";
  else if (e.kind === "operate" && !isNpcUnshackle(e) && !isDiscoveryOperation(before, e) || e.kind === "tag" && e.tag === "open") kind = "gate";
  const materials = e.materials.length ? e.materials : e.kind === "consume" || e.kind === "detach" ? [e.target] : [];
  const used = materials.length ? snapshots(materials) : snapshots([...after.attachments, ...(after.living?.links ?? [])]
    .filter(link => link.target === e.target && ![...before.attachments, ...(before.living?.links ?? [])].some(old => old.target === link.target && old.material === link.material)).map(link => link.material));
  const anchor = e.kind === "detach" ? [...before.attachments, ...(before.living?.links ?? [])].find(link=>link.material === e.target)?.target : undefined;
  const courtPartner=kind==="conversation" && e.target==="court-charter" ? here(before).find(person=>person.kind==="person" && outcome.changes.some(line=>line.startsWith(`${person.name} accepts`)))?.id : undefined;
  return {kind,actor:e.kind === "operate" && !isDiscoveryOperation(before, e) ? e.name : e.kind === "rest" ? "kevin" : "player",target:anchor ?? beat.target,
    ...(courtPartner ? {partner:courtPartner} : e.kind === "contact" || kind === "contact" && e.target === "safari-wildebeest" ? {partner:e.target} : e.kind === "assist-repair" ? {partner:"milo"} : e.kind === "rest" ? {partner:"player"} : {}),
    ...(used.length ? {materials:used} : {}),gesture:e.kind === "operate" && isDiscoveryOperation(before, e) ? e.name : e.kind === "contact" ? e.name : e.kind === "rest" ? "treat" : kind === "gate" ? e.enabled ? "open" : "close" : e.kind};
}

/** Keep every physical route and consequential frame. Only their dwell changes. */
export function beatDuration(beat: RoomBeat): number {
  if (beat.route) return walkDuration(beat.route) + 40;
  if (beat.kind === "speech" || beat.kind === "interrupted") return Math.min(9000, Math.max(3500, beat.text.length * 38));
  if (beat.kind === "strike") return 360;
  if (beat.preparation) return 500;
  // A committed material-use receipt finishes with its tool gesture. Separate
  // consequences (closure, injury, refusal, reports) keep their own dwell.
  if (beat.kind === "notice" && beat.interaction?.kind === "tool"
    && ["brace", "connect", "detach"].includes(beat.interaction.gesture ?? "")
    && beat.interaction.materials?.length) return 1000;
  if (["transfer", "open", "closed"].includes(beat.kind)) return 1200;
  return 1800;
}

/** Adjacent pickups and their walks are one preparation, without losing frames. */
export function preparationGroup(beats: RoomBeat[], index: number): boolean {
  const routine = (beat: RoomBeat) => !!beat.preparation || beat.kind === "approach" && beat.target === "player";
  if (!beats[index] || !routine(beats[index])) return false;
  let first = index, last = index;
  while (first > 0 && routine(beats[first - 1])) first--;
  while (last + 1 < beats.length && routine(beats[last + 1])) last++;
  return beats.slice(first, last + 1).some(beat => beat.preparation);
}
