import { equippedSwordAvailable } from "./unshackle";
import { swordCustodyDescription, swordHeldByPlayer } from "./sword-custody";
import { throwMaterial, landThrow, burningPerson } from "./projectiles";
import { currentRules, looseMaterial } from "./world-rules";
import { approachForEffect, contactRules, type ContactMotion } from "./physical-contact";
/** Combat is journalled through ordinary proposals; old journeys acquire no new state until a fight. */
import type { Effect, Proposal, World } from "./engine";
export type Combat = { health: Record<string, number>; disarmed: string[]; engaged: string[]; surrendered: string[]; openingTurn: number | null; burns?: Record<string, {litAt:number}> };
const STATS: Record<string, { health: number; damage: number }> = {
  player: { health: 24, damage: 5 }, gary: { health: 12, damage: 3 }, milo: { health: 10, damage: 1 },
  kevin: { health: 20, damage: 4 }, witness: { health: 14, damage: 3 }, echo: { health: 24, damage: 6 }, thud: { health: 18, damage: 5 }, overseer: { health: 20, damage: 4 },
};
export const combatKinds = ["strike", "defend", "disarm", "retreat"] as const;
export const isCombatEffect = (e: Effect) => e.kind === "throw" || e.kind === "rearm" || (combatKinds as readonly string[]).includes(e.kind);
export const isAttack = (e: Effect) => e.kind === "strike" || e.kind === "disarm" || e.kind === "throw";
export function vitality(w: World, id: string) {
  const max = STATS[id]?.health ?? 10;
  return { health: w.combat?.health[id] ?? max, max };
}
export const subdued = (w: World, id: string) => vitality(w, id).health === 0 || Boolean(w.combat?.surrendered.includes(id));
export const journeyLost = (w: World) => vitality(w, "player").health === 0 || vitality(w, "milo").health === 0;
export function combatStatus(w: World, id: string): string {
  return vitality(w, id).health === 0 ? "Defeated" : burningPerson(w,id) ? "Burning" : w.combat?.surrendered.includes(id) ? "Yielded" : w.combat?.disarmed.includes(id) ? "Disarmed" : opponents(w).some(t => t.id === id) ? "Fighting" : "";
}
/** Only enemies currently able and willing to strike. Distraction buys one attempt. */
export const opponents = (w: World) => w.things.filter(t => (t.room === w.room || t.room === "party") && w.combat?.engaged.includes(t.id) && !subdued(w, t.id) && !t.tags.some(tag => ["bound", "friendly", "distracted"].includes(tag)));
function ensure(w: World): Combat {
  return w.combat ??= { health: {}, disarmed: [], engaged: [], surrendered: [], openingTurn: null };
}
export function validateCombat(w: World, p: Proposal) {
  const maneuvers = p.effects.filter(isCombatEffect);
  if (!maneuvers.length) return;
  if (maneuvers.length !== 1 || p.effects.some(e => !isCombatEffect(e) && e.kind !== "say") || p.garyDecision !== "none") throw new Error("Choose one combat move per turn. Prepare objects, make deals or collect belongings in a separate attempt.");
  if (w.things.find(t => t.id === "player")?.tags.includes("bound")) throw new Error("Free yourself before fighting or retreating.");
  const e = maneuvers[0];
  if (w.swordCustody && !equippedSwordAvailable(w) && (["strike", "disarm"].includes(e.kind) && !e.materials.length || e.kind === "defend")) throw new Error("You do not carry an available sword. Recover it before a sword attack or guard, use a real improvised weapon, or retreat.");
  if (e.kind === "rearm") {
    if (!contactRules(w)) throw new Error("Rearming needs a current free expedition.");
    const target = w.things.find(t => t.id === e.target && t.kind === "person" && (t.room === w.room || t.room === "party"));
    if (!target || target.id === "player" || vitality(w, target.id).health === 0) throw new Error("Choose a living person here who can take up their weapon.");
    if (!w.combat?.disarmed.includes(target.id)) throw new Error(`${target.name} is not disarmed. Their weapon is already ready.`);
    if (target.tags.includes("bound")) throw new Error(`Free ${target.name}'s hands before rearming them.`);
    if (e.materials.length || e.name || e.traits.length) throw new Error("Rearm restores their own combat equipment. It does not transfer, create or consume a loose item.");
    if (p.risk === "safe" && !target.tags.includes("friendly") && target.id !== "milo" && !(target.id === "gary" && w.garyPermission) && !w.combat.surrendered.includes(target.id)) throw new Error(`${target.name} may refuse your approach. Rearming an unwilling person needs an uncertain or bold attempt.`);
    return;
  }
  if (e.kind !== "defend" && p.risk === "safe") throw new Error("An attack, disarm or retreat can fail. Choose uncertain or bold risk.");
  if (e.kind === "defend" || e.kind === "retreat") {
    if (e.target !== "player" || e.materials.length) throw new Error("Defend or retreat targets you (player). It needs no material.");
    if (!opponents(w).length) throw new Error("No one is attacking you here. You can explore freely.");
    if (e.kind === "defend" && p.risk !== "safe") throw new Error("Defending reliably reduces the next blow. Review it as safe; reduced damage is still shown.");
    return;
  }
  const target = w.things.find(t => t.id === e.target && t.kind === "person" && (t.room === w.room || t.room === "party"));
  if (!target || target.id === "player" || vitality(w, target.id).health === 0) throw new Error("Choose someone in this room who has not been defeated.");
  if (e.kind === "throw") { throwMaterial(w,e); return; }
  if (e.kind === "disarm" && w.combat?.disarmed.includes(e.target)) throw new Error("They are already disarmed. Try a different move.");
  if (e.materials.length > 1) throw new Error("Choose your equipped sword or one improvised weapon.");
  if (e.materials.length) {
    const weapon = w.things.find(t => t.id === e.materials[0] && (t.room === w.room || t.room === "party"));
    if (!weapon || weapon.kind !== "object" || !weapon.tags.includes("portable") || !weapon.tags.some(t => t === "metal" || t === "wooden") || weapon.tags.some(t => t === "broken" || t === "burning") || !["entry", "table", "gate", "player", "milo"].includes(weapon.place) || w.attachments.some(a => a.material === weapon.id || a.target === weapon.id) || currentRules(w) && !looseMaterial(w,weapon)) throw new Error("An improvised weapon needs one available, intact, loose metal or wooden object. Your equipped sword needs no material.");
  }
}
/** Missing the swing still provokes its target; narration cannot erase that consequence. */
export function provoke(w: World, p: Proposal, changes: string[]) {
  const e = p.effects.find(isAttack); if (!e) return;
  const c = ensure(w), target = w.things.find(t => t.id === e.target)!;
  c.surrendered = c.surrendered.filter(id => id !== target.id);
  target.tags = target.tags.filter(tag => tag !== "friendly");
  if (!c.engaged.includes(target.id)) { c.engaged.push(target.id); changes.push(`${target.name} will fight back while able.`); }
  if (target.id === "gary" && w.garyPermission) { w.garyPermission = false; w.garyTrust = Math.max(-3, w.garyTrust - 1); changes.push("Gary withdraws his permission: you attacked him."); }
}
export function combatEffect(w: World, e: Effect, risk: Proposal["risk"], changes: string[]): boolean {
  if (!isCombatEffect(e)) return false;
  if (e.kind === "throw") { landThrow(w,e,true,changes); return true; }
  const c = ensure(w);
  if (e.kind === "defend") {
    c.openingTurn = w.turn + 1;
    changes.push("You guard with your sword: incoming blows are reduced by 4 this turn. Your next strike or disarm gains 20 percentage points.");
  } else if (e.kind === "retreat") {
    const ids = w.things.filter(t => t.room === w.room || t.room === "party").map(t => t.id);
    c.engaged = c.engaged.filter(id => !ids.includes(id));
    w.things.find(t => t.id === "player")!.place = "entry"; delete w.navigation;
    changes.push("You break away to the entrance. The fight stops; injuries remain. Milo and the gate are unchanged.");
  } else {
    const target = w.things.find(t => t.id === e.target)!;
    if (e.kind === "rearm") {
      c.disarmed = c.disarmed.filter(id => id !== target.id);
      changes.push(`You help ${target.name} ready their own weapon again. Their blows can deal ${STATS[target.id]?.damage ?? 3} damage again. Injuries and allegiance are unchanged.`);
    } else if (e.kind === "disarm") {
      c.disarmed.push(target.id);
      changes.push(`${target.name} is disarmed. Their blows deal only 1 damage from now on; they can still guard the gate.`);
    } else {
      damagePerson(w,target.id,risk === "bold" ? 7 : 5,changes,`You hit ${target.name}`);
    }
  }
  return true;
}
export function damagePerson(w: World, id: string, damage: number, changes: string[], lead: string) {
  const c = ensure(w), target = w.things.find(t=>t.id===id)!, before = vitality(w,id);
  c.health[id] = Math.max(0,before.health-damage);
  changes.push(`${lead} for ${Math.min(before.health,damage)} damage. Health: ${before.health} → ${c.health[id]}/${before.max}.`);
  if (c.health[id] === 0) changes.push(`${target.name} is defeated and cannot attack, guard or report.`);
  else if (c.health[id] <= 3 && !["echo","milo","player"].includes(id) && !c.surrendered.includes(id)) { c.surrendered.push(id); changes.push(`${target.name} yields. They stop fighting and no longer block you or send reports.`); }
}
export function combatBonus(w: World, p: Proposal): { bonus: number; reason: string } | null {
  const attack = p.effects.find(isAttack); if (!attack) return null;
  if (w.combat?.openingTurn === w.turn) return { bonus: 20, reason: "Your guarded opening supports this move: +20 percentage points." };
  const target = w.things.find(t => t.id === attack.target);
  if (target?.tags.some(t => t === "distracted" || t === "bound") || subdued(w, attack.target)) return { bonus: 15, reason: "Your target cannot respond normally: +15 percentage points." };
  return null;
}
/** Enemies respond to the actual outcome, not to an AI-authored damage claim. */
export function retaliation(w: World, p: Proposal, success: boolean, changes: string[], motions?: ContactMotion[]) {
  if (!w.combat) return;
  const defending = success && p.effects.some(e => e.kind === "defend");
  for (const enemy of opponents(w)) {
    if (journeyLost(w)) break;
    if (contactRules(w) && !approachForEffect(w, enemy.id, "player", "contact", motions ?? [], true)) {
      changes.push(`${enemy.name} cannot reach you through the obstacles. No blow lands.`); continue;
    }
    const disarmed = w.combat.disarmed.includes(enemy.id);
    const shield = w.things.some(t => t.kind === "object" && t.place === "player" && t.tags.includes("barrier") && !t.tags.some(tag => tag === "broken" || tag === "burning"));
    const knownScreen = enemy.id === "echo" && w.reports.some(r => r.kind === "construction" && r.status === "sent");
    const damage = Math.max(0, (disarmed ? 1 : STATS[enemy.id]?.damage ?? 3) - (defending ? 4 : 0) - (shield && !knownScreen ? 1 : 0));
    const before = vitality(w, "player");
    w.combat.health.player = Math.max(0, before.health - damage);
    changes.push(damage ? `${enemy.name} hits back for ${Math.min(damage, before.health)} damage${shield && !knownScreen ? " after your carried barrier absorbs 1" : ""}. Your health: ${before.health} → ${w.combat.health.player}/${before.max}.` : `You block ${enemy.name}’s blow. Your health stays ${before.health}/${before.max}.`);
  }
  if (journeyLost(w)) changes.push(vitality(w, "player").health === 0 ? "You fall. This journey is over; your journal is kept. Start a new approach when ready." : "Milo has fallen. You can no longer bring him out; this journey is over. Your journal is kept.");
}
export function combatContext(w: World) {
  return { ...(w.opening ? {swordStance:!swordHeldByPlayer(w) ? "unavailable" : w.swordSheathed ? "sheathed" : "drawn"} : {}), equippedWeapon: !swordHeldByPlayer(w) ? swordCustodyDescription(w) + " Sword attacks and sword guard are unavailable; use an actual improvised weapon or retreat." : (w.swordSheathed ? "Your sword is sheathed. A sword attack or guard draws it during that combat turn. " : "") + "Your sword: 5 damage on an uncertain hit, 7 on a bold hit. It is equipped combat gear, not a loose crafting material or a key.", ...(contactRules(w) ? {rearming: "rearm restores a present disarmed person's own combat equipment after a reachable approach. No loose item is created or transferred; injuries, surrender and allegiance remain. Friendly or yielded people cooperate. Bound or defeated people cannot be rearmed."} : {}), people: w.things.filter(t => t.kind === "person" && (t.room === w.room || t.room === "party")).map(t => ({ id: t.id, ...vitality(w, t.id), status: combatStatus(w, t.id), ...(contactRules(w) ? {disarmed: !!w.combat?.disarmed.includes(t.id)} : {}), ...(w.combat?.burns?.[t.id] ? {burnActionsRemaining:Math.max(0,w.combat.burns[t.id].litAt+2-w.turn)} : {}), retaliation: w.combat?.disarmed.includes(t.id) ? 1 : STATS[t.id]?.damage ?? 3 })), activeOpponents: opponents(w).map(t => t.id), defeated: journeyLost(w) };
}

export function combatProposal(kind: typeof combatKinds[number], target = "player"): Proposal {
  const name = { gary: "Gary", witness: "the Witness", echo: "Echo", kevin: "Kevin", milo: "Milo", thud: "Thud", overseer: "the Overseer" }[target] ?? target;
  const purpose = { strike: `Strike ${name} with your sword.`, disarm: `Try to disarm ${name}.`, defend: "Guard against the next blow, then look for an opening.", retreat: "Break away from the fight and return to the entrance." }[kind];
  return { status: "ready", garyDecision: "none", agreements: [], understanding: purpose, assumption: "", reason: "Wounds carry into later rooms. Check both outcomes before committing.", risk: kind === "defend" ? "safe" : "uncertain", effects: [{ kind, target, tag: "quiet", enabled: false, place: "entry", materials: [], name: "", traits: [], text: "" }] };
}
