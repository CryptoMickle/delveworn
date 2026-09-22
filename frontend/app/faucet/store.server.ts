import { mkdir, open, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface FaucetStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, seconds: number, onlyIfAbsent?: boolean): Promise<boolean>;
  remove(key: string, value: string): Promise<void>;
  consume(key: string, limit: number, seconds: number): Promise<boolean>;
}

export class RedisFaucetStore implements FaucetStore {
  constructor(private url: string, private token: string, private prefix: string) {}
  private key(key: string) { return `dw:faucet:${this.prefix}:${key}`; }
  private async command(args: (string | number)[]): Promise<unknown> {
    const response = await fetch(this.url, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(5_000),
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error("Faucet storage unavailable");
    const data = await response.json();
    if (data.error || !("result" in data)) throw new Error("Faucet storage unavailable");
    return data.result;
  }
  async get(key: string) {
    const value = await this.command(["GET", this.key(key)]);
    if (value !== null && typeof value !== "string") throw new Error("Invalid faucet record");
    return value;
  }
  async put(key: string, value: string, seconds: number, onlyIfAbsent = false) {
    return await this.command(["SET", this.key(key), value, "EX", seconds, ...(onlyIfAbsent ? ["NX"] : [])]) === "OK";
  }
  async remove(key: string, value: string) {
    await this.command(["EVAL", 'if redis.call("GET",KEYS[1]) == ARGV[1] then return redis.call("DEL",KEYS[1]) end return 0', 1, this.key(key), value]);
  }
  async consume(key: string, limit: number, seconds: number) {
    const count = await this.command(["EVAL", 'local n=redis.call("INCR",KEYS[1]); if n==1 then redis.call("EXPIRE",KEYS[1],ARGV[1]) end; return n', 1, this.key(key), seconds]);
    return typeof count === "number" && count <= limit;
  }
}

type Data = Record<string, { value: string; expires: number }>;

// Local development keeps quotas across reloads. Production must use Redis.
export class LocalFaucetStore implements FaucetStore {
  constructor(private path: string) {}
  private async change<T>(work: (data: Data) => T): Promise<T> {
    await mkdir(dirname(this.path), { recursive: true });
    const lock = await open(`${this.path}.lock`, "wx", 0o600);
    try {
      let data: Data = {};
      try { data = JSON.parse(await readFile(this.path, "utf8")); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
      for (const key of Object.keys(data)) if (data[key].expires <= Date.now()) delete data[key];
      const result = work(data);
      const temporary = `${this.path}.${crypto.randomUUID()}.tmp`;
      await writeFile(temporary, JSON.stringify(data), { mode: 0o600 });
      await rename(temporary, this.path);
      return result;
    } finally {
      await lock.close();
      await unlink(`${this.path}.lock`);
    }
  }
  get(key: string) { return this.change(data => data[key]?.value ?? null); }
  put(key: string, value: string, seconds: number, onlyIfAbsent = false) {
    return this.change(data => {
      if (onlyIfAbsent && data[key]) return false;
      data[key] = { value, expires: Date.now() + seconds * 1000 };
      return true;
    });
  }
  async remove(key: string, value: string) {
    await this.change(data => { if (data[key]?.value === value) delete data[key]; });
  }
  consume(key: string, limit: number, seconds: number) {
    return this.change(data => {
      const record = data[key] ?? { value: "0", expires: Date.now() + seconds * 1000 };
      record.value = String(Number(record.value) + 1);
      data[key] = record;
      return Number(record.value) <= limit;
    });
  }
}
