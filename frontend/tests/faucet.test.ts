import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseEther, zeroAddress, type Address, type Hex } from "viem";
import { generatePrivateKey } from "viem/accounts";
import { createFaucetBackend } from "../app/faucet/backend.server";
import { FaucetService, type FaucetChain } from "../app/faucet/service.server";
import { LocalFaucetStore, type FaucetStore } from "../app/faucet/store.server";
import { GET, POST } from "../app/api/faucet/route";

const wallet = (n: number) => `0x${n.toString(16).padStart(40, "0")}` as Address;
const funder = wallet(999);
const hash = `0x${"a".repeat(64)}` as Hex;
class MemoryStore implements FaucetStore {
  data = new Map<string, string>();
  async get(key: string) { return this.data.get(key) ?? null; }
  async put(key: string, value: string, _seconds: number, nx = false) {
    if (nx && this.data.has(key)) return false;
    this.data.set(key, value); return true;
  }
  async remove(key: string, value: string) { if (this.data.get(key) === value) this.data.delete(key); }
  async consume(key: string, limit: number) {
    const count = Number(this.data.get(key) || 0) + 1;
    this.data.set(key, String(count)); return count <= limit;
  }
}
function fixture(overrides: Partial<FaucetChain> = {}, store: FaucetStore = new MemoryStore()) {
  const sent: Hex[] = [];
  const chain: FaucetChain = {
    chainId: async () => 50312,
    balance: async address => address === funder ? parseEther("100") : BigInt(0),
    prepare: async () => ({ hash, raw: "0x1234" }),
    broadcast: async raw => { sent.push(raw); },
    receipt: async () => "pending",
    ...overrides,
  };
  return { store, chain, sent, service: new FaucetService(store, chain, funder) };
}

test("only a funded Shannon faucet can prepare a payout", async () => {
  for (const overrides of [
    { chainId: async () => 5031 },
    { balance: async () => BigInt(0) },
  ]) {
    const f = fixture(overrides);
    assert.equal((await f.service.claim(wallet(1), "ip")).status, "unavailable");
    assert.equal(f.sent.length, 0);
  }
  const f = fixture();
  for (const target of ["bad-address", zeroAddress, funder]) {
    assert.equal((await f.service.claim(target, "ip")).status, "error");
  }
  assert.equal(f.sent.length, 0);
});

test("already-funded wallets do not consume a payout", async () => {
  const f = fixture({ balance: async () => parseEther("1") });
  assert.equal((await f.service.claim(wallet(1), "ip")).status, "funded");
  assert.equal(f.sent.length, 0);
});

test("hash is durable before broadcast; lost RPC replies and retries never pay twice", async () => {
  const store = new MemoryStore();
  let attempts = 0;
  const f = fixture({ broadcast: async () => {
    assert.equal(JSON.parse((await store.get(`wallet:${wallet(1)}`))!).hash, hash);
    attempts++;
    throw new Error("RPC response lost after submission");
  } }, store);
  assert.equal((await f.service.claim(wallet(1), "ip")).status, "pending");
  const anotherServer = new FaucetService(store, f.chain, funder);
  assert.equal((await anotherServer.claim(wallet(1), "ip")).hash, hash);
  assert.equal(attempts, 2); // Re-broadcasting the identical signed transaction is safe.
  f.chain.receipt = async () => "success";
  assert.equal((await anotherServer.status(wallet(1))).status, "confirmed");
  assert.equal(attempts, 2);
});

test("an ambiguous pending transfer blocks new recipients until it is confirmed", async () => {
  let prepared = 0;
  const f = fixture({ prepare: async () => { prepared++; return { hash, raw: "0x1234" }; } });
  await f.service.claim(wallet(1), "ip1");
  const restarted = new FaucetService(f.store, f.chain, funder);
  assert.equal((await restarted.claim(wallet(2), "ip2")).status, "limited");
  assert.equal(prepared, 1);
  assert.deepEqual(f.sent, ["0x1234", "0x1234"]);
  f.chain.receipt = async () => "success";
  assert.equal((await restarted.claim(wallet(2), "ip2")).status, "confirmed");
  assert.equal(prepared, 2);
});

test("concurrent server instances cannot race the sender nonce or wallet claim", async () => {
  let release!: () => void;
  let preparing!: () => void;
  const entered = new Promise<void>(resolve => { preparing = resolve; });
  const block = new Promise<void>(resolve => { release = resolve; });
  const f = fixture({ prepare: async () => { preparing(); await block; return { hash, raw: "0x1234" }; } });
  const first = f.service.claim(wallet(1), "ip1");
  await entered;
  const second = new FaucetService(f.store, f.chain, funder);
  assert.equal((await second.claim(wallet(2), "ip2")).status, "limited");
  release(); await first;
  assert.equal(f.sent.length, 1);
});

test("reverted transfers are never presented as received tokens", async () => {
  const f = fixture({ receipt: async () => "reverted" });
  const result = await f.service.claim(wallet(1), "ip");
  assert.equal(result.status, "limited");
  assert.match(result.message, /No tokens were received/);
  await f.service.claim(wallet(1), "ip");
  assert.equal(f.sent.length, 1);
});

test("pre-broadcast preparation failure allows retry; storage failure prevents broadcast", async () => {
  const f = fixture({ prepare: async () => { throw new Error("RPC down"); } });
  await assert.rejects(() => f.service.claim(wallet(1), "ip"));
  assert.equal(await f.store.get(`wallet:${wallet(1)}`), null);
  assert.equal(await f.store.get("sender-lock"), null);
  const originalPut = f.store.put.bind(f.store);
  f.store.put = async (key, value, seconds, nx) => {
    if (value.includes(hash)) throw new Error("Storage down");
    return originalPut(key, value, seconds, nx);
  };
  f.chain.prepare = async () => ({ hash, raw: "0x1234" });
  await assert.rejects(() => f.service.claim(wallet(1), "ip"));
  assert.equal(f.sent.length, 0);
});

test("per-IP and total daily limits bound wallet farming", async () => {
  const f = fixture({ receipt: async () => "success" });
  for (let i = 1; i <= 3; i++) assert.equal((await f.service.claim(wallet(i), "same-ip")).status, "confirmed");
  assert.equal((await f.service.claim(wallet(4), "same-ip")).status, "limited");
  const daily = fixture({ receipt: async () => "success" });
  for (let i = 1; i <= 50; i++) await daily.service.claim(wallet(i), `ip-${i}`);
  assert.equal((await daily.service.claim(wallet(51), "ip-51")).status, "limited");
  assert.equal(daily.sent.length, 50);
});

test("development storage survives a new instance and only releases its own lock", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dw-faucet-test-"));
  try {
    const path = join(directory, "state.json");
    const first = new LocalFaucetStore(path);
    await first.put("claim", "pending-hash", 86400, true);
    const second = new LocalFaucetStore(path);
    assert.equal(await second.get("claim"), "pending-hash");
    assert.equal(await second.put("claim", "replacement", 86400, true), false);
    await second.remove("claim", "wrong-owner");
    assert.equal(await first.get("claim"), "pending-hash");
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("activation requires a dedicated key and durable production storage", () => {
  const key = generatePrivateKey();
  const enabled = { DELVEWORN_FAUCET_ENABLED: "true", DELVEWORN_FAUCET_PRIVATE_KEY: key };
  assert.equal(createFaucetBackend({}), null);
  assert.equal(createFaucetBackend({ DELVEWORN_FAUCET_ENABLED: "true", PRIVATE_KEY: key }), null);
  assert.equal(createFaucetBackend({ ...enabled, NEXT_PUBLIC_DEPLOYMENT: "riseTestnet" }), null);
  assert.equal(createFaucetBackend({ ...enabled, NODE_ENV: "production" }), null);
  assert.ok(createFaucetBackend({ ...enabled, NODE_ENV: "development" }));
});

test("HTTP endpoints fail closed when disabled and reject cross-site claims", async () => {
  assert.equal((await GET(new Request("https://delveworn.app/api/faucet"))).status, 503);
  const foreign = new Request("https://delveworn.app/api/faucet", { method: "POST", headers: { origin: "https://other.example", "content-type": "application/json" }, body: JSON.stringify({ address: wallet(1) }) });
  assert.equal((await POST(foreign)).status, 403);
});
