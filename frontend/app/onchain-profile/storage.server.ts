import { mkdir, open, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { isValidLeaderboardNamespace } from "../leaderboard/redis-store";
import { profileScopeKey, type ProfileChallenge, type ProfileScope } from "./core";

type SavedProfile = { displayName: string | null; issuedAt: number; revision: string };
export interface OnchainProfileStore {
  getNames(scope: ProfileScope, players: string[]): Promise<Record<string, string | null>>;
  revision(scope: ProfileScope, player: string): Promise<string | null>;
  issue(challenge: ProfileChallenge): Promise<void>;
  challenge(nonce: string): Promise<ProfileChallenge | null>;
  save(challenge: ProfileChallenge): Promise<boolean>;
  rateLimit(key: string, limit: number, seconds: number): Promise<boolean>;
}

const RATE_SCRIPT = `local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n`;
const SAVE_SCRIPT = `
local challenge=redis.call('GET',KEYS[1])
if not challenge or challenge~=ARGV[1] then return 0 end
local clock=redis.call('TIME')
local now=tonumber(clock[1])*1000+math.floor(tonumber(clock[2])/1000)
if tonumber(cjson.decode(challenge).expiresAt)<=now then redis.call('DEL',KEYS[1]); return 0 end
local current=redis.call('HGET',KEYS[2],ARGV[2])
local revision=''
if current then revision=cjson.decode(current).revision or '' end
if revision~=ARGV[4] then
  redis.call('DEL',KEYS[1]); return 0
end
redis.call('HSET',KEYS[2],ARGV[2],ARGV[3])
redis.call('DEL',KEYS[1])
return 1
`;

export class RedisOnchainProfileStore implements OnchainProfileStore {
  private readonly prefix: string;
  constructor(private readonly options: { url: string; token: string; namespace?: string; fetcher?: typeof fetch }) {
    if (!isValidLeaderboardNamespace(options.namespace)) throw new Error("Invalid profile namespace.");
    this.prefix = `${options.namespace ? `dw:lb:ns:${options.namespace}` : "dw:lb"}:profile:v1`;
  }
  private async command(command: (string | number)[]): Promise<unknown> {
    const response = await (this.options.fetcher ?? fetch)(this.options.url.replace(/\/+$/, ""), {
      method: "POST", headers: { authorization: `Bearer ${this.options.token}`, "content-type": "application/json" },
      body: JSON.stringify(command), cache: "no-store", signal: AbortSignal.timeout(5_000),
    });
    const text = await response.text();
    if (!response.ok || text.length > 128_000) throw new Error("Profile storage unavailable.");
    const payload = JSON.parse(text) as { result?: unknown; error?: unknown };
    if (payload.error || !("result" in payload)) throw new Error("Profile storage rejected operation.");
    return payload.result;
  }
  private challengeKey(nonce: string) { return `${this.prefix}:challenge:${nonce}`; }
  private namesKey(scope: ProfileScope) { return `${this.prefix}:${profileScopeKey(scope)}:names`; }
  async getNames(scope: ProfileScope, players: string[]) {
    if (!players.length) return {};
    const values = await this.command(["HMGET", this.namesKey(scope), ...players.map(player => player.toLowerCase())]);
    if (!Array.isArray(values) || values.length !== players.length) throw new Error("Invalid profile names.");
    return Object.fromEntries(players.map((player, index) => {
      const saved = typeof values[index] === "string" ? JSON.parse(values[index]) as SavedProfile : null;
      return [player.toLowerCase(), typeof saved?.displayName === "string" ? saved.displayName : null];
    }));
  }
  async revision(scope: ProfileScope, player: string) {
    const value = await this.command(["HGET", this.namesKey(scope), player.toLowerCase()]);
    if (value === null) return null;
    if (typeof value !== "string") throw new Error("Invalid profile version.");
    const profile = JSON.parse(value) as SavedProfile;
    return typeof profile.revision === "string" ? profile.revision : null;
  }
  async issue(challenge: ProfileChallenge) {
    const result = await this.command(["SET", this.challengeKey(challenge.nonce), JSON.stringify(challenge), "EX", 300, "NX"]);
    if (result !== "OK") throw new Error("Could not create a display-name request.");
  }
  async challenge(nonce: string) {
    const value = await this.command(["GET", this.challengeKey(nonce)]);
    if (value === null) return null;
    if (typeof value !== "string") throw new Error("Invalid display-name request.");
    return JSON.parse(value) as ProfileChallenge;
  }
  async save(challenge: ProfileChallenge) {
    const saved: SavedProfile = { displayName: challenge.displayName, issuedAt: challenge.issuedAt, revision: challenge.nonce };
    return await this.command(["EVAL", SAVE_SCRIPT, 2, this.challengeKey(challenge.nonce), this.namesKey(challenge),
      JSON.stringify(challenge), challenge.player.toLowerCase(), JSON.stringify(saved), challenge.previousRevision ?? ""]) === 1;
  }
  async rateLimit(key: string, limit: number, seconds: number) {
    const count = await this.command(["EVAL", RATE_SCRIPT, 1, `${this.prefix}:rate:${key}`, seconds]);
    if (typeof count !== "number") throw new Error("Invalid profile rate limit.");
    return count <= limit;
  }
}

type LocalData = {
  names: Record<string, SavedProfile>;
  challenges: Record<string, ProfileChallenge>;
  rates: Record<string, { count: number; expiresAt: number }>;
};

/** Development only. Production must use shared durable Redis storage. */
export class LocalOnchainProfileStore implements OnchainProfileStore {
  constructor(private readonly file: string, private readonly now: () => number = Date.now) {}
  private async read(): Promise<LocalData> {
    try {
      const value = JSON.parse(await readFile(this.file, "utf8")) as LocalData;
      if (!value.names || !value.challenges || !value.rates) throw new Error("Invalid local profile storage.");
      return value;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return { names: {}, challenges: {}, rates: {} };
      throw error;
    }
  }
  private async update<T>(work: (data: LocalData) => T): Promise<T> {
    await mkdir(dirname(this.file), { recursive: true });
    const lock = `${this.file}.lock`;
    let handle: Awaited<ReturnType<typeof open>> | null = null;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      try { handle = await open(lock, "wx", 0o600); break; } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        try {
          if (Date.now() - (await stat(lock)).mtimeMs > 30_000) await unlink(lock);
        } catch (statError) { if ((statError as NodeJS.ErrnoException).code !== "ENOENT") throw statError; }
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    }
    if (!handle) throw new Error("Local profile storage is busy.");
    try {
      const data = await this.read();
      for (const [nonce, challenge] of Object.entries(data.challenges)) if (challenge.expiresAt <= this.now()) delete data.challenges[nonce];
      for (const [key, rate] of Object.entries(data.rates)) if (rate.expiresAt <= this.now()) delete data.rates[key];
      const result = work(data);
      const temporary = `${this.file}.${randomUUID()}.tmp`;
      await writeFile(temporary, JSON.stringify(data), { encoding: "utf8", flag: "wx", mode: 0o600 });
      await rename(temporary, this.file);
      return result;
    } finally { await handle.close(); await unlink(lock).catch(() => undefined); }
  }
  async getNames(scope: ProfileScope, players: string[]) {
    const data = await this.read();
    return Object.fromEntries(players.map(player => [player.toLowerCase(), data.names[`${profileScopeKey(scope)}:${player.toLowerCase()}`]?.displayName ?? null]));
  }
  async revision(scope: ProfileScope, player: string) {
    return (await this.read()).names[`${profileScopeKey(scope)}:${player.toLowerCase()}`]?.revision ?? null;
  }
  async issue(challenge: ProfileChallenge) {
    await this.update(data => {
      data.challenges[challenge.nonce] = challenge;
    });
  }
  async challenge(nonce: string) { return (await this.read()).challenges[nonce] ?? null; }
  async save(challenge: ProfileChallenge) {
    return this.update(data => {
      const existing = data.challenges[challenge.nonce];
      if (!existing || existing.expiresAt <= this.now() || JSON.stringify(existing) !== JSON.stringify(challenge)) return false;
      const key = `${profileScopeKey(challenge)}:${challenge.player.toLowerCase()}`;
      delete data.challenges[challenge.nonce];
      if ((data.names[key]?.revision ?? null) !== challenge.previousRevision) return false;
      data.names[key] = { displayName: challenge.displayName, issuedAt: challenge.issuedAt, revision: challenge.nonce };
      return true;
    });
  }
  async rateLimit(key: string, limit: number, seconds: number) {
    return this.update(data => {
      const rate = data.rates[key] ?? { count: 0, expiresAt: this.now() + seconds * 1_000 };
      rate.count += 1; data.rates[key] = rate;
      return rate.count <= limit;
    });
  }
}

export function createOnchainProfileStore(environment: Record<string, string | undefined> = process.env): OnchainProfileStore | null {
  const namespace = environment.DELVEWORN_LEADERBOARD_NAMESPACE;
  if (!isValidLeaderboardNamespace(namespace) || environment.DELVEWORN_LEADERBOARD_ENABLED === "false") return null;
  const url = environment.KV_REST_API_URL ?? environment.UPSTASH_REDIS_REST_URL;
  const token = environment.KV_REST_API_TOKEN ?? environment.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new RedisOnchainProfileStore({ url, token, namespace });
  if (environment.NODE_ENV === "production") return null;
  return new LocalOnchainProfileStore(environment.DELVEWORN_PROFILE_LOCAL_FILE ?? join(tmpdir(), `delveworn-onchain-profile${namespace ? `-${namespace}` : ""}.json`));
}
