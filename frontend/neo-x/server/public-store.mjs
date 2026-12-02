const ENTER = `
local t = redis.call("TIME")
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
redis.call("ZREMRANGEBYSCORE", KEYS[1], "-inf", now)
if redis.call("ZCARD", KEYS[1]) >= 8 then return 0 end
redis.call("ZADD", KEYS[1], now + 120000, ARGV[1])
redis.call("PEXPIRE", KEYS[1], 121000)
return 1
`;

// All instances use the Redis clock. A waiter must acquire the actual turn
// after waking up, even if its serverless instance was suspended mid-request.
const PACE = `
local t = redis.call("TIME")
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
local expiry = redis.call("ZSCORE", KEYS[1], ARGV[1])
if not expiry or tonumber(expiry) <= now then return -1 end
if redis.call("SET", KEYS[2], "1", "NX", "PX", 800) then return 0 end
return math.max(1, redis.call("PTTL", KEYS[2]))
`;

// These counters intentionally have no expiry. A missed response or a process
// restart cannot silently replenish the allowance for this pilot.
const CONSUME = `
local account = ARGV[1]
local function count(field)
  return tonumber(redis.call("HGET", KEYS[1], field) or 0)
end
local kind = "ordinary"
if count(kind) >= 18 or count(kind .. ":" .. account) >= 6 then
  if ARGV[2] ~= "1" then return 0 end
  kind = "recovery"
  if count(kind) >= 6 or count(kind .. ":" .. account) >= 2 then return -1 end
end
redis.call("HINCRBY", KEYS[1], kind, 1)
redis.call("HINCRBY", KEYS[1], kind .. ":" .. account, 1)
return 1
`;

export class RelayHttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function unavailable() {
  return new RelayHttpError(503, "T4 demo storage is unavailable. Try again later.");
}

export function createPublicStore(env, fetcher = fetch) {
  // Choose credentials as a pair; never send one store's token to another URL.
  const candidates = [
    [env.NEO_X_REDIS_REST_URL, env.NEO_X_REDIS_REST_TOKEN],
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
  ];
  const [rawUrl, token] = candidates.find(([url, secret]) => url !== undefined || secret !== undefined) ?? [];
  const namespace = env.NEO_X_REDIS_NAMESPACE ?? "m1";
  let url;
  try { url = new URL(rawUrl); } catch { throw unavailable(); }
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
      url.search || url.hash || !token?.trim() || !/^[A-Za-z0-9_-]{1,48}$/.test(namespace)) throw unavailable();
  const prefix = "neo-x:t4:" + namespace;
  const leases = prefix + ":leases";

  async function command(args) {
    try {
      const response = await fetcher(url.origin, {
        method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify(args), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw unavailable();
      const data = await response.json();
      if (!data || data.error || !Object.hasOwn(data, "result")) throw unavailable();
      return data.result;
    } catch { throw unavailable(); }
  }

  return {
    async available() {
      if (await command(["PING"]) !== "PONG") throw unavailable();
    },
    async enter(requestId) {
      const entered = await command(["EVAL", ENTER, 1, leases, requestId]);
      if (entered === 0) throw new RelayHttpError(429, "T4 relay busy. Try again shortly.");
      if (entered !== 1) throw unavailable();
    },
    async leave(requestId) {
      await command(["ZREM", leases, requestId]);
    },
    async pace(requestId) {
      for (;;) {
        const wait = await command(["EVAL", PACE, 2, leases, prefix + ":pace", requestId]);
        if (wait === 0) return;
        if (!Number.isInteger(wait) || wait < 0 || wait > 800) throw unavailable();
        await new Promise(resolve => setTimeout(resolve, wait));
      }
    },
    async consume(account, recovery) {
      const result = await command(["EVAL", CONSUME, 1, prefix + ":sends", account, recovery ? "1" : "0"]);
      if (result === 0) throw new RelayHttpError(429, "T4 pilot broadcast limit reached.");
      if (result === -1) throw new RelayHttpError(429, "T4 pilot recovery broadcast limit reached.");
      if (result !== 1) throw unavailable();
    },
  };
}

