// Independently implemented from RULES_V1.md. No live-game imports or UI RNG.
export const RULES_VERSION = 1;
export const MAX_ACTIONS = 40;
export const ACTIONS = { attack: 1, storm: 2, potion: 3 } as const;
export type Action = keyof typeof ACTIONS;
export type Outcome = 0 | 1 | 2; // fighting, victory, death
export type Start = {
  hp: number; maxHp: number; monsterHp: number; monsterDamage: number;
  potions: number; weapon: number; armor: number;
};
export type State = {
  hp: number; monsterHp: number; potions: number; potionsUsed: number;
  rng: number; turns: number; outcome: Outcome; gold: number;
};
export const DEFAULT_START: Readonly<Start> = Object.freeze({
  hp: 100, maxHp: 100, monsterHp: 30, monsterDamage: 5,
  potions: 3, weapon: 0, armor: 0,
});

export class RuleError extends Error {
  code: string;
  constructor(code: string) { super(code); this.name = "RuleError"; this.code = code; }
}
function check(ok: boolean, code: string): asserts ok { if (!ok) throw new RuleError(code); }
export function validateStart(start: Start, seed: number): void {
  check(Object.values(start).every(Number.isSafeInteger), "InvalidStart");
  check(Number.isInteger(seed) && seed >= 1 && seed <= 0xffff_ffff, "InvalidStart");
  check(start.maxHp >= 1 && start.maxHp <= 100 && start.hp >= 1 && start.hp <= start.maxHp, "InvalidStart");
  check(start.monsterHp >= 1 && start.monsterHp <= 1_000, "InvalidStart");
  check(start.monsterDamage >= 1 && start.monsterDamage <= 20, "InvalidStart");
  check(start.potions >= 0 && start.potions <= 3, "InvalidStart");
  check(start.weapon >= 0 && start.weapon <= 5 && start.armor >= 0 && start.armor <= 5, "InvalidStart");
}
export function initialState(start: Start, seed: number): State {
  validateStart(start, seed);
  return { hp: start.hp, monsterHp: start.monsterHp, potions: start.potions,
    potionsUsed: 0, rng: seed, turns: 0, outcome: 0, gold: 0 };
}
export function nextRandom(state: State, range: number): number {
  let x = state.rng;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  state.rng = x >>> 0;
  // The largest product is 100 * uint32, exactly representable in JS.
  return Math.floor(state.rng * range / 0x1_0000_0000);
}
function retaliation(state: State, start: Start): number {
  const raw = start.monsterDamage - 1 + nextRandom(state, 3);
  return Math.max(raw <= start.armor ? 1 : raw - start.armor, Math.floor((raw + 1) / 2));
}
export function step(before: State, start: Start, action: number): State {
  check(before.turns < MAX_ACTIONS, "TooManyActions");
  check(before.outcome === 0, "AfterTerminal");
  check(action === 1 || action === 2 || action === 3, "UnknownAction");
  const state = { ...before };
  state.turns++;
  if (action === 3) {
    check(state.potions > 0, "NoPotions");
    check(state.potionsUsed < 2, "PotionLimit");
    check(state.hp < start.maxHp, "FullHealth");
    state.potions--; state.potionsUsed++;
    const incoming = Math.floor((retaliation(state, start) + 1) / 2);
    // Same ordering as the reference: apply counterattack before max-HP cap.
    state.hp = Math.min(start.maxHp, Math.max(0, state.hp + 25 - incoming));
  } else {
    const base = 10 + 2 * start.weapon;
    let damage: number;
    if (action === 1) {
      damage = base - 2 + nextRandom(state, 5);
      if (nextRandom(state, 100) < 15) damage *= 2;
    } else damage = nextRandom(state, 2 * base + 1);
    state.monsterHp = Math.max(0, state.monsterHp - damage);
    if (state.monsterHp === 0) { state.outcome = 1; state.gold = 5; return state; }
    state.hp = Math.max(0, state.hp - retaliation(state, start));
  }
  if (state.hp === 0) state.outcome = 2;
  return state;
}
export function replay(start: Start, seed: number, actions: readonly number[]): State {
  check(actions.length <= MAX_ACTIONS, "TooManyActions");
  let state = initialState(start, seed);
  for (const action of actions) state = step(state, start, action);
  return state;
}
export function encodeActions(actions: readonly number[]): `0x${string}` {
  check(actions.every(a => Number.isInteger(a) && a >= 0 && a <= 255), "UnknownAction");
  return `0x${actions.map(a => a.toString(16).padStart(2, "0")).join("")}`;
}
export function decodeActions(hex: string): number[] {
  check(/^0x(?:[0-9a-fA-F]{2})*$/.test(hex), "InvalidEncoding");
  return Array.from({length: (hex.length - 2) / 2}, (_, i) => parseInt(hex.slice(2 + i * 2, 4 + i * 2), 16));
}
