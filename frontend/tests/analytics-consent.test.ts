import assert from "node:assert/strict";
import test from "node:test";
import { parseAnalyticsConsent, CONSENT_LIFETIME_MS, clearAnalyticsMarkers } from "../app/analytics-consent";
import { registerChallengeStart, registerChallengeCompletion, trackChallenge } from "../app/challenge/analytics";
import { trackLivingDungeon } from "../app/living-dungeon/analytics";

test("only an explicit, current, versioned choice is valid", () => {
  const now = 2_000_000_000_000;
  const record = { version: 1, choice: "granted", savedAt: now - 1 };
  assert.equal(parseAnalyticsConsent(JSON.stringify(record), now), "granted");
  assert.equal(parseAnalyticsConsent(JSON.stringify({ ...record, choice: "denied" }), now), "denied");
  for (const raw of [null, "bad", "true", "{}", JSON.stringify({ ...record, version: 0 }),
    JSON.stringify({ ...record, choice: "yes" }), JSON.stringify({ ...record, savedAt: now + 1 }),
    JSON.stringify({ ...record, savedAt: now - CONSENT_LIFETIME_MS })]) {
    assert.equal(parseAnalyticsConsent(raw, now), null);
  }
});

test("missing consent prevents all marker access and both event senders", () => {
  const storage = { getItem() { throw Error("must not read analytics markers"); }, setItem() { throw Error("must not write analytics markers"); } };
  assert.deepEqual(registerChallengeStart(storage, "2026-W49"), { uniqueStart: false, returnVisit: false });
  assert.equal(registerChallengeCompletion(storage, "2026-W49", "run"), false);
  trackChallenge("challenge_started", "2026-W49");
  trackLivingDungeon("living_run_started", { entry_point: "home", variant: "menu", returning: false });
});

test("analytics cleanup preserves saves, preferences and the consent record", t => {
  const data = new Map([
    ["delveworn_weekly_last_challenge_v3", "2026-W49"],
    ["delveworn_weekly_started_v2:2026-W38", "1"],
    ["delveworn_weekly_completed_v1:2026-W38:run", "1"],
    ["__va_attribution", "old attribution"],
    ["delveworn_analytics_consent_v1", "choice"],
    ["delveworn_weekly_save_v3:2026-W49", "saved progress"],
    ["delveworn_sound", "on"],
  ]);
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: {
    get length() { return data.size; }, key: (i: number) => [...data.keys()][i], removeItem: (key: string) => data.delete(key),
  } } });
  t.after(() => descriptor ? Object.defineProperty(globalThis, "window", descriptor) : Reflect.deleteProperty(globalThis, "window"));
  clearAnalyticsMarkers();
  assert.deepEqual([...data.keys()], ["delveworn_analytics_consent_v1", "delveworn_weekly_save_v3:2026-W49", "delveworn_sound"]);
});
