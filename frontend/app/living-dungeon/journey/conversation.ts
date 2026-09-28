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
/** Recover advice from the validated journal, including after a reload. Advice
 * is deliberately separate from executed outcomes and editable preferences. */
export function recentConversation(save: Save) {
  return [...(save.archive ? expandArchive(save.archive) : []), ...save.entries]
    .filter(e => "proposal" in e && !e.proposal.effects.every(x => x.kind === "remember" || x.kind === "forget"))
    .slice(-6).flatMap(e => {
      if (!("proposal" in e)) return [];
      const advice = e.proposal.effects.filter(x => x.kind === "reflect");
      return [{ kind: advice.length ? "advice" as const : "attempt" as const,
        understoodIntent: e.proposal.understanding,
        reply: advice.map(x => x.text).join(" ") }];
    });
}
export function conversationFor(world: World, c: ConversationContext, save?: Save) {
  return { ...c, selected: world.things.some(t => t.id === c.selected && (t.room === world.room || t.room === "party")) ? c.selected : null,
    recent: save ? recentConversation(save) : [] };
}
/** A harmless floor walk may happen while an idea is interpreted. Revalidate it
 * against the latest position before committing, never against an old snapshot. */
export const actionBinding = (s: Save) => JSON.stringify(
  { version: s.version >= 4 ? s.version : 1, ...(s.version >= 5 ? { legacyEntries:s.legacyEntries } : {}), ...(s.version >= 6 ? { contactEntries:s.contactEntries } : {}), ...(s.version >= 7 ? { materialEntries:s.materialEntries } : {}), ...(s.version >= 8 ? { helperEntries:s.helperEntries } : {}), ...(s.version >= 9 ? { reportEntries:s.reportEntries } : {}), ...(s.version >= 10 ? { soundEntries:s.soundEntries } : {}), ...(s.version >= 11 ? { spacingEntries:s.spacingEntries } : {}), ...(s.scenario ? {scenario:s.scenario} : {}), runId:s.runId, entries: [...(s.archive?expandArchive(s.archive):[]),...s.entries].filter(e => !("walk" in e)) },
  (_key, value) => value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value,
);
