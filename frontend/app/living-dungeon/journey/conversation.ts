import { expandArchive } from "./save-archive";
import type { Save, World } from "./engine";

export type ConversationContext = { selected: string | null; turns: { attempt: string; question: string }[] };
export const emptyConversation = (): ConversationContext => ({ selected: null, turns: [] });
export function validConversation(value: unknown): value is ConversationContext {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const c = value as ConversationContext;
  const clean = (s: unknown, max: number) => typeof s === "string" && s.length <= max && !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
  return Object.keys(c).sort().join() === "selected,turns" && (c.selected === null || clean(c.selected, 48))
    && Array.isArray(c.turns) && c.turns.length <= 4 && c.turns.every(t => t && Object.keys(t).sort().join() === "attempt,question" && clean(t.attempt, 1000) && clean(t.question, 480));
}
export function conversationFor(world: World, c: ConversationContext) {
  return { ...c, selected: world.things.some(t => t.id === c.selected && (t.room === world.room || t.room === "party")) ? c.selected : null };
}
/** A harmless floor walk may happen while an idea is interpreted. Revalidate it
 * against the latest position before committing, never against an old snapshot. */
export const actionBinding = (s: Save) => JSON.stringify(
  { version: s.version === 4 ? 4 : 1, runId:s.runId, entries: [...(s.archive?expandArchive(s.archive):[]),...s.entries].filter(e => !("walk" in e)) },
  (_key, value) => value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value,
);
