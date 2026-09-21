import { FIRST_EXPEDITION } from "./campaign";
import { createRun, transition } from "./engine";
import { hash } from "./protocol";
import { restore as restoreV5, replay as replayV5 } from "./legacy-v5/storage";
import type { Run as RunV5 } from "./legacy-v5/types";
import type { CampaignId, Command, Run, SaveEnvelope } from "./types";

// Keep the existing storage slot: the envelope, not its key, owns the format version.
export const SAVE_KEY = "delveworn:mind-beneath:v2";
export const MAX_JOURNAL = 12_000;
export const MAX_SAVE_BYTES = 4_000_000;
export function envelope(run: Run): SaveEnvelope {
  const data = { ...(run.campaign ? { campaign: run.campaign } : {}), version: 6 as const, rules: "mind-beneath-5" as const, ...(run.balancedAt === undefined ? {} : { balancedAt: run.balancedAt }), ...(run.refinedAt === undefined ? {} : { refinedAt: run.refinedAt }), ...(run.upgradedAt === undefined ? {} : { upgradedAt: run.upgradedAt }), runId: run.runId, seed: run.seed, revision: run.revision, journal: run.journal };
  return { ...data, checksum: hash(data) };
}
/** Replay old revisions with their frozen engine; apply fixes to future actions only. */
function upgrade(run: RunV5): Run {
  return { ...run, version: 6, rules: "mind-beneath-5", balancedAt: run.revision, balanceFromRoom: run.room.index + 1 };
}
export function replay(seed: number, runId: string, journal: SaveEnvelope["journal"], upgradedAt?: number, refinedAt?: number, balancedAt?: number, campaign?: CampaignId): Run | null {
  if (campaign !== undefined && (campaign !== FIRST_EXPEDITION || balancedAt !== undefined || upgradedAt !== undefined || refinedAt !== undefined)) return null;
  if (balancedAt !== undefined && (!Number.isSafeInteger(balancedAt) || balancedAt < 0 || balancedAt > journal.length)) return null;
  if ((upgradedAt !== undefined || refinedAt !== undefined) && balancedAt === undefined) return null;
  let run: Run;
  if (balancedAt !== undefined) {
    const historical = replayV5(seed, runId, journal.slice(0, balancedAt), upgradedAt, refinedAt);
    if (!historical) return null;
    run = upgrade(historical);
  } else run = createRun(seed, runId, campaign);
  for (const entry of journal.slice(balancedAt ?? 0)) {
    if (!entry || entry.revision !== run.revision || !entry.command || typeof entry.command !== "object") return null;
    const next = transition(run, entry.command as Command, entry.revision, false);
    if (next === run) return null;
    run = next;
  }
  run.journal = structuredClone(journal);
  return run;
}
export function restore(value: unknown): Run | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as SaveEnvelope;
  if (v.version !== 6) { const old = restoreV5(value); return old ? upgrade(old) : null; }
  if (v.rules !== "mind-beneath-5" || typeof v.runId !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(v.runId)
    || !Number.isSafeInteger(v.seed) || v.seed < 0 || v.seed > 0xffffffff || !Number.isSafeInteger(v.revision)
    || !Array.isArray(v.journal) || v.journal.length > MAX_JOURNAL || v.revision !== v.journal.length) return null;
  const { checksum, ...data } = v;
  if (checksum !== hash(data)) return null;
  try { return replay(v.seed, v.runId, v.journal, v.upgradedAt, v.refinedAt, v.balancedAt, v.campaign); } catch { return null; }
}
export function decodeSave(raw: string): Run | null {
  if (raw.length > MAX_SAVE_BYTES || new TextEncoder().encode(raw).length > MAX_SAVE_BYTES) return null;
  try { return restore(JSON.parse(raw)); } catch { return null; }
}
export type SaveResult = "saved" | "conflict" | "unavailable" | "limit";
export function persist(storage: Pick<Storage, "getItem" | "setItem">, run: Run, expected: number | null, key = SAVE_KEY): SaveResult {
  try {
    const existing = storage.getItem(key);
    if (existing && expected !== null) {
      const header = JSON.parse(existing) as SaveEnvelope;
      if (header.runId !== run.runId || header.revision !== expected) return "conflict";
    } else if (existing && expected === null) return "conflict";
    const raw = JSON.stringify(envelope(run));
    if (new TextEncoder().encode(raw).length > MAX_SAVE_BYTES || run.journal.length > MAX_JOURNAL) return "limit";
    storage.setItem(key, raw);
    return "saved";
  } catch { return "unavailable"; }
}
/** V0 remains untouched. It cannot truthfully be converted into observations it never recorded. */
export function legacyNotice(storage: Pick<Storage, "getItem">): boolean {
  try { return !!storage.getItem("delveworn_living_dungeon_v1"); } catch { return false; }
}
