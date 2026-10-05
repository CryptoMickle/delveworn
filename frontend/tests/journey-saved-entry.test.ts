import test from "node:test";
import assert from "node:assert/strict";
import { ARCHIVED_JOURNEYS, archivedJourneys, hasEarlierSavedGames, savedJourneys, journeyEntry } from "../app/living-dungeon/journey/saved-journeys";
import { CAMPAIGN_SAVE_KEY, SAVE_KEY, HEART_SAVE_KEY } from "../app/living-dungeon/journey/save-keys";

function presence(entries: [string, string][]) {
  const source = new Map(entries), reads: string[] = [];
  const before = [...source];
  const saved = savedJourneys(() => ({ getItem(key) { reads.push(key); return source.get(key) ?? null; } }));
  assert.deepEqual([...source], before);
  return { saved, reads };
}
test("a new player has one canonical start, with no archive options", () => {
  const { saved, reads } = presence([]);
  assert.equal(journeyEntry(saved).href, "/living-dungeon");
  assert.equal(journeyEntry(saved).label, "Start your journey");
  assert.equal(hasEarlierSavedGames(saved), false);
  assert.deepEqual(archivedJourneys(saved), []);
  assert.deepEqual(new Set(reads), new Set([CAMPAIGN_SAVE_KEY, ...ARCHIVED_JOURNEYS.flatMap(slot => [...slot.keys])]));
});
test("only the campaign slot determines Continue; even unreadable or empty progress is preserved", () => {
  for (const raw of ["unreadable-but-protected", "", "  {unfinished\r\n"]) {
    const { saved } = presence([[CAMPAIGN_SAVE_KEY, raw]]);
    assert.equal(journeyEntry(saved).href, "/living-dungeon");
    assert.equal(journeyEntry(saved).label, "Continue your journey");
    assert.equal(hasEarlierSavedGames(saved), false);
  }
});
test("each historical slot stays explicit in the archive and never becomes the primary game", () => {
  for (const slot of ARCHIVED_JOURNEYS) for (const key of slot.keys) for (const raw of ["unreadable", ""]) {
    const { saved } = presence([[key, raw]]);
    assert.equal(journeyEntry(saved).href, "/living-dungeon");
    assert.equal(journeyEntry(saved).label, "Start your journey");
    assert.match(journeyEntry(saved).note, /earlier progress remains available in Saved games/);
    assert.equal(hasEarlierSavedGames(saved), true);
    assert.deepEqual(archivedJourneys(saved), [slot]);
  }
});
test("all saved versions remain available while campaign has the only primary Continue", () => {
  const entries: [string, string][] = [CAMPAIGN_SAVE_KEY, ...ARCHIVED_JOURNEYS.flatMap(slot => [...slot.keys])].map(key => [key, `protected:${key}`]);
  const { saved } = presence(entries);
  assert.equal(journeyEntry(saved).href, "/living-dungeon");
  assert.equal(journeyEntry(saved).label, "Continue your journey");
  assert.deepEqual(archivedJourneys(saved), ARCHIVED_JOURNEYS);
  assert.equal(archivedJourneys(saved).filter(slot => slot.field === "freeplay").length, 1);
  assert.equal(archivedJourneys(saved).find(slot => slot.field === "earlier")?.href, "/living-dungeon/archive/original");
});
test("loading and unavailable storage do not claim a new game or route to a historical mode", () => {
  assert.equal(journeyEntry(null).href, "/living-dungeon");
  assert.equal(journeyEntry(null).label, "Finding your saved game…");
  assert.equal(hasEarlierSavedGames(null), false);
  const saved = savedJourneys(() => { throw Error("blocked"); });
  assert.equal(saved.unavailable, true);
  assert.equal(journeyEntry(saved).href, "/living-dungeon");
  assert.equal(journeyEntry(saved).label, "Open Living Dungeon");
  assert.deepEqual(archivedJourneys(saved), []);
});
test("a later read failure keeps known saved progress visible without claiming absent slots", () => {
  const saved = savedJourneys(() => ({ getItem(key) {
    if (key === CAMPAIGN_SAVE_KEY || key === HEART_SAVE_KEY) return "protected";
    if (key === SAVE_KEY) throw Error("storage changed");
    return null;
  } }));
  assert.equal(saved.unavailable, true);
  assert.equal(journeyEntry(saved).label, "Continue your journey");
  assert.deepEqual(archivedJourneys(saved).map(slot => slot.field), ["heart"]);
});
