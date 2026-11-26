import { swordCustodyItem } from "./sword-custody";
import { expandArchive } from "./save-archive";
import type { Save, World } from "./engine";

// Optional only for compatibility with already-open clients. New attempts keep
// the selection from when they were sent, separately from the current inspection.
export type ConversationTurn = { attempt: string; question: string; selected?: string | null };
export type ConversationContext = { selected: string | null; turns: ConversationTurn[] };
export const emptyConversation = (): ConversationContext => ({ selected: null, turns: [] });
export function validConversation(value: unknown): value is ConversationContext {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const c = value as ConversationContext;
  const clean = (s: unknown, max: number) => typeof s === "string" && s.length <= max && !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
  return Object.keys(c).sort().join() === "selected,turns" && (c.selected === null || clean(c.selected, 48))
    && Array.isArray(c.turns) && c.turns.length <= 4 && c.turns.every(t => {
      if (!t || typeof t !== "object" || Array.isArray(t)) return false;
      const keys = Object.keys(t).sort().join();
      return (keys === "attempt,question" || keys === "attempt,question,selected" && (t.selected === null || clean(t.selected, 48)))
        && clean(t.attempt, 1000) && clean(t.question, 480);
    });
}
/** Recover advice from the validated journal, including after a reload. Advice
 * is deliberately separate from executed outcomes and editable preferences. */
export function recentConversation(save: Save) {
  const recent: { kind: "advice" | "attempt"; understoodIntent: string; reply: string }[] = [];
  const collect = (entries: Save["entries"]) => {
    for (let index = entries.length - 1; index >= 0 && recent.length < 6; index--) {
      const entry = entries[index];
      if (!("proposal" in entry) || entry.proposal.effects.every(effect => effect.kind === "remember" || effect.kind === "forget")) continue;
      const advice = entry.proposal.effects.filter(effect => effect.kind === "reflect");
      recent.push({
        kind: advice.length ? "advice" : "attempt",
        understoodIntent: entry.proposal.understanding,
        reply: advice.map(effect => effect.text).join(" "),
      });
    }
  };
  collect(save.entries);
  if (recent.length < 6 && save.archive) collect(expandArchive(save.archive));
  return recent.reverse();
}
export function conversationFor(world: World, c: ConversationContext, save?: Save) {
  const sword=swordCustodyItem(world);
  const known=sword ? [...world.things,sword] : world.things;
  const present = (id: string | null) => known.some(t => t.id === id && (t.room === world.room || t.room === "party")) ? id : null;
  return { ...c, selected: present(c.selected),
    turns: c.turns.map(t => t.selected === undefined ? t : { ...t, selected: present(t.selected) }),
    recent: save ? recentConversation(save) : [] };
}
/** A harmless floor walk may happen while an idea is interpreted. Revalidate it
 * against the latest position before committing, never against an old snapshot. */
export const actionBinding = (s: Save) => JSON.stringify(
  { version: s.version >= 4 ? s.version : 1, ...(s.echoReserveVersion!==undefined?{echoReserveVersion:s.echoReserveVersion}:{}), ...(s.campaignVersion!==undefined?{campaignVersion:s.campaignVersion}:{}), ...(s.version >= 5 ? { legacyEntries:s.legacyEntries } : {}), ...(s.version >= 6 ? { contactEntries:s.contactEntries } : {}), ...(s.version >= 7 ? { materialEntries:s.materialEntries } : {}), ...(s.version >= 8 ? { helperEntries:s.helperEntries } : {}), ...(s.version >= 9 ? { reportEntries:s.reportEntries } : {}), ...(s.version >= 10 ? { soundEntries:s.soundEntries } : {}), ...(s.version >= 11 ? { spacingEntries:s.spacingEntries } : {}), ...(s.repairSupportEntries !== undefined ? {repairSupportEntries:s.repairSupportEntries} : {}), ...(s.discoveryVersion !== undefined ? {discoveryVersion:s.discoveryVersion,discoveryEntries:s.discoveryEntries??0} : {}), ...(s.miloWaitEntries !== undefined ? {miloWaitEntries:s.miloWaitEntries} : {}), ...(s.scenario ? {scenario:s.scenario} : {}), runId:s.runId, entries: [...(s.archive?expandArchive(s.archive):[]),...s.entries].filter(e => !("walk" in e)) },
  (_key, value) => value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value,
);
