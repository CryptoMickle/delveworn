import { isNpcUnshackle, GARY_RELEASE_REFUSAL } from "./npc-unshackle";
import { campaignRoomStory } from './campaign-story';
import { travelsAlone, waitingMessage } from "./milo-wait";
import { chainToolName, openingUnshackleFailureText } from "./unshackle";
import { burningPerson } from "./projectiles";
import { isConstruction } from "./construction";
import { isGiftAgreement } from "./item-agreements";
/** Visual receipts of a resolved turn. Never used for previews or to change the simulation. */
import { vitality } from "./combat";
import { here, type Proposal, type Tag, type Thing, type World } from "./engine";
import { roomLayout, sceneLocation, shortName, type Point } from "./scene-layout";
import { roomDefinition } from "./rooms";
import { walkDuration } from "./navigation";
import { reportRules, reportIntroduction } from "./report-delivery";

export type RoomBeat = {
  kind: "strike" | "throw" | "approach" | "sound" | "speech" | "transfer" | "move" | "craft" | "damage" | "free" | "bound" | "wet" | "open" | "closed" | "dark" | "fire" | "quiet" | "friendly" | "distracted" | "broken" | "disguised" | "report" | "miss" | "notice" | "interrupted";
  target: string; name: string; text: string; point: Point; from?: Point; item?: Thing;
  route?: Point[]; frame?: World; face?: Record<string, Point>;
  /** Presentation evidence only. A swing is distinct from damage actually dealt. */
  source?: string; weapon?: string; cause?: "melee" | "throw" | "fire" | "other";
  condition?: { tag: Tag; enabled: boolean };
  /** Presentation only: an ingredient pickup on the way to the real action. */
  preparation?: boolean;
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
      if (e.kind === "agreement" && t && outcome.success) add("notice", t.id, outcome.changes.find(line => line.includes(e.name === "handover" ? "hands you" : isGiftAgreement(e) || e.name === "trade" ? "yours to keep" : "releases you")) ?? "The agreement changed.");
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
      add("miss", operation?.name ?? proposal.effects.find(e => e.target && e.kind !== "say")?.target ?? "player", operation ? isNpcUnshackle(operation) ? GARY_RELEASE_REFUSAL : "The request was refused." : failure && outcome.changes.includes(failure) ? failure : "This step failed. Time still passed.");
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
        add(t.tags.includes(tag) ? gained : removed, t.id, service ? "Gary unlocks Milo’s chain · Iron key" : operation ? `${earlier.find(person=>person.id===operation.name)!.name} ${operation.enabled?"opened":"closed"} the gate` : tool ? `${t.id === "thud" ? "Clasp forced open" : chosen === "key" ? "Unlocked" : "Chain forced open"} · ${tool}` : t.tags.includes(tag) ? label : tag === "broken" && outcome.success && proposal.effects.some(e=>(e.kind==="fit-repair"||e.kind==="assist-repair")&&e.target===t.id) ? outcome.changes.find(line=>line.startsWith("You fit ")) ?? undo : undo);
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
  if (!beats.length) add("notice", "player", outcome.changes[0] ?? "One turn passes.");
  return { id: `${after.runId}:${after.turn}`, room: after.room, turn: after.turn, beats };
}
/** Keep every physical route and consequential frame. Only their dwell changes. */
export function beatDuration(beat: RoomBeat): number {
  if (beat.route) return walkDuration(beat.route) + 40;
  if (beat.kind === "speech" || beat.kind === "interrupted") return Math.min(9000, Math.max(3500, beat.text.length * 38));
  if (beat.kind === "strike") return 360;
  if (beat.preparation) return 500;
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
