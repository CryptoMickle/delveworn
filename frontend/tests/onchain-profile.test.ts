import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { privateKeyToAccount } from "viem/accounts";
import { type Address } from "viem";
import { PROFILE_CHALLENGE_LIFETIME_MS, profileDisplayName, type ProfileScope } from "../app/onchain-profile/core";
import {
  getOnchainDisplayNames, handleOnchainProfileChallenge, handleOnchainProfileGet, handleOnchainProfilePut,
  type ProfileHandlerOptions, type ProfileOwnershipReader,
} from "../app/onchain-profile/server";
import { createOnchainProfileStore, LocalOnchainProfileStore, RedisOnchainProfileStore } from "../app/onchain-profile/storage.server";

const owner = privateKeyToAccount(`0x${"11".repeat(32)}`);
const stranger = privateKeyToAccount(`0x${"22".repeat(32)}`);
const SMART = "0x3333333333333333333333333333333333333333" as Address;
const SCOPE: ProfileScope = { chainId: 50312, contract: "0x4444444444444444444444444444444444444444" };
const ORIGIN = "https://delveworn.example";
type Issued = { nonce: string; message: string; expiresAt: string };

function request(path: string, method: string, body?: unknown, origin = ORIGIN) {
  return new Request(`${ORIGIN}/api/onchain-profile${path}`, {
    method, headers: { origin, "content-type": "application/json", "x-real-ip": "127.0.0.1" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "dw-profile-test-"));
  let clock = Date.parse("2026-10-23T10:00:00Z");
  const store = new LocalOnchainProfileStore(join(directory, "profile.json"), () => clock);
  let adminCalls = 0;
  const ownership: ProfileOwnershipReader = {
    getChainId: async () => SCOPE.chainId,
    isAdmin: async (player, signer) => { adminCalls += 1; return player === SMART && signer === owner.address; },
  };
  const options: ProfileHandlerOptions = { store, scope: SCOPE, now: () => clock, ownership };
  return { directory, store, options, adminCalls: () => adminCalls, advance: (ms: number) => { clock += ms; }, close: () => rm(directory, { recursive: true, force: true }) };
}
async function issue(options: ProfileHandlerOptions, name = "Dungeon Runner", player: Address = owner.address, signer: Address = owner.address) {
  const response = await handleOnchainProfileChallenge(request("/challenge", "POST", { player, signer, displayName: name }), options);
  assert.equal(response.status, 200, await response.clone().text());
  return await response.json() as Issued;
}
async function signAndSave(challenge: Issued, options: ProfileHandlerOptions, account = owner) {
  const signature = await account.signMessage({ message: challenge.message });
  return handleOnchainProfilePut(request("", "PUT", { nonce: challenge.nonce, signature }), options);
}

test("normalizes optional names and rejects HTML, reserved names, controls and long names", () => {
  assert.equal(profileDisplayName("  Ｒｕｎｎｅｒ  12  "), "Runner 12");
  assert.equal(profileDisplayName("Åse-2"), "Åse-2");
  assert.equal(profileDisplayName("  "), null);
  for (const bad of ["a", "a".repeat(21), "<script>", "Admin", "Delveworn helper", "name\u202e"])
    assert.throws(() => profileDisplayName(bad));
});

test("real EOA signature saves durably and can clear its public name", async () => {
  const f = await fixture();
  try {
    const challenge = await issue(f.options, "  Bright  Blade  ");
    for (const bound of ["Bright Blade", ORIGIN, "50312", SCOPE.contract, owner.address, challenge.nonce, challenge.expiresAt]) assert.ok(challenge.message.includes(bound));
    assert.match(challenge.message, /does not send a transaction or grant wallet permissions/);
    const saved = await signAndSave(challenge, f.options);
    assert.equal(saved.status, 200);
    assert.deepEqual(await saved.json(), { player: owner.address, displayName: "Bright Blade" });
    assert.equal(f.adminCalls(), 0, "an EOA owner does not need a contract-admin lookup");
    const newStore = new LocalOnchainProfileStore(join(f.directory, "profile.json"));
    assert.equal((await newStore.getNames(SCOPE, [owner.address]))[owner.address.toLowerCase()], "Bright Blade");
    const get = await handleOnchainProfileGet(request(`?player=${owner.address}`, "GET"), f.options);
    assert.deepEqual(await get.json(), { enabled: true, player: owner.address, displayName: "Bright Blade" });
    f.advance(1);
    assert.equal((await signAndSave(await issue(f.options, ""), f.options)).status, 200);
    assert.equal((await getOnchainDisplayNames([owner.address], f.options))[owner.address.toLowerCase()], null);
  } finally { await f.close(); }
});

test("an owner may name its smart account; a session signer or stranger cannot", async () => {
  const f = await fixture();
  try {
    assert.equal((await signAndSave(await issue(f.options, "Smart Runner", SMART), f.options)).status, 200);
    assert.equal(f.adminCalls(), 1);
    const notOwner = await issue(f.options, "Forged Name", SMART, stranger.address);
    assert.equal((await signAndSave(notOwner, f.options, stranger)).status, 403);
    assert.equal((await getOnchainDisplayNames([SMART], f.options))[SMART.toLowerCase()], "Smart Runner");
  } finally { await f.close(); }
});

test("a signature by another wallet and a tampered message cannot change the profile", async () => {
  const f = await fixture();
  try {
    const challenge = await issue(f.options);
    assert.equal((await signAndSave(challenge, f.options, stranger)).status, 401);
    const signature = await owner.signMessage({ message: challenge.message.replace("Dungeon Runner", "Altered Name") });
    assert.equal((await handleOnchainProfilePut(request("", "PUT", { nonce: challenge.nonce, signature }), f.options)).status, 401);
    assert.equal((await getOnchainDisplayNames([owner.address], f.options))[owner.address.toLowerCase()], null);
  } finally { await f.close(); }
});

test("consuming a challenge is atomic across racing requests and cannot be replayed", async () => {
  const f = await fixture();
  try {
    const challenge = await issue(f.options);
    const signature = await owner.signMessage({ message: challenge.message });
    const responses = await Promise.all(Array.from({ length: 2 }, () => handleOnchainProfilePut(request("", "PUT", { nonce: challenge.nonce, signature }), f.options)));
    assert.deepEqual(responses.map(response => response.status).sort(), [200, 409]);
    assert.equal((await signAndSave(challenge, f.options)).status, 409);
  } finally { await f.close(); }
});

test("an older signed request cannot overwrite a more recently issued saved name", async () => {
  const f = await fixture();
  try {
    const old = await issue(f.options, "Old Name");
    f.advance(1);
    const recent = await issue(f.options, "New Name");
    assert.equal((await signAndSave(recent, f.options)).status, 200);
    assert.equal((await signAndSave(old, f.options)).status, 409);
    assert.equal((await getOnchainDisplayNames([owner.address], f.options))[owner.address.toLowerCase()], "New Name");
  } finally { await f.close(); }
});

test("unsigned requests cannot invalidate an owner's challenge; one signed save wins equal-time requests", async () => {
  const f = await fixture();
  try {
    const older = await issue(f.options, "Old Name", SMART);
    const recent = await issue(f.options, "New Name", SMART);
    await issue(f.options, "Unsigned Name", SMART, owner.address);
    await issue(f.options, "Other Signer", SMART, stranger.address);
    assert.equal((await signAndSave(recent, f.options)).status, 200);
    assert.equal((await signAndSave(older, f.options)).status, 409);
    assert.equal((await getOnchainDisplayNames([SMART], f.options))[SMART.toLowerCase()], "New Name");
  } finally { await f.close(); }
});

test("expiry is enforced again after a slow ownership lookup", async () => {
  const f = await fixture();
  try {
    const challenge = await issue(f.options);
    const response = await signAndSave(challenge, { ...f.options, ownership: {
      ...f.options.ownership!, getChainId: async () => { f.advance(PROFILE_CHALLENGE_LIFETIME_MS); return SCOPE.chainId; },
    } });
    assert.equal(response.status, 409);
    assert.equal((await getOnchainDisplayNames([owner.address], f.options))[owner.address.toLowerCase()], null);
  } finally { await f.close(); }
});

test("proxy HTTPS is accepted only for the request host", async () => {
  const f = await fixture();
  try {
    const body = JSON.stringify({ player: owner.address, signer: owner.address, displayName: "Runner" });
    const proxied = new Request("http://delveworn.example/api/onchain-profile/challenge", { method: "POST", headers: {
      origin: ORIGIN, "content-type": "application/json", "x-forwarded-proto": "https",
    }, body });
    assert.equal((await handleOnchainProfileChallenge(proxied, f.options)).status, 200);
    const spoofed = new Request("http://delveworn.example/api/onchain-profile/challenge", { method: "POST", headers: {
      origin: "https://evil.example", "content-type": "application/json", "x-forwarded-proto": "https", "x-forwarded-host": "evil.example",
    }, body });
    assert.equal((await handleOnchainProfileChallenge(spoofed, f.options)).status, 403);
  } finally { await f.close(); }
});

test("Next localhost canonicalization accepts the browser's actual Host and binds that origin", async () => {
  const f = await fixture();
  try {
    const localOrigin = "http://127.0.0.1:3147";
    const headers = { origin: localOrigin, host: "127.0.0.1:3147", "content-type": "application/json" };
    const challengeResponse = await handleOnchainProfileChallenge(new Request("http://localhost:3147/api/onchain-profile/challenge", {
      method: "POST", headers, body: JSON.stringify({ player: owner.address, signer: owner.address, displayName: "Local Runner" }),
    }), f.options);
    assert.equal(challengeResponse.status, 200);
    const challenge = await challengeResponse.json() as Issued;
    assert.ok(challenge.message.includes(`Website: ${localOrigin}`));
    const signature = await owner.signMessage({ message: challenge.message });
    const saved = await handleOnchainProfilePut(new Request("http://localhost:3147/api/onchain-profile", {
      method: "PUT", headers, body: JSON.stringify({ nonce: challenge.nonce, signature }),
    }), f.options);
    assert.equal(saved.status, 200);
    const malicious = await handleOnchainProfileChallenge(new Request("http://localhost:3147/api/onchain-profile/challenge", {
      method: "POST", headers: { ...headers, origin: "https://evil.example", "x-forwarded-host": "evil.example" },
      body: JSON.stringify({ player: owner.address, signer: owner.address, displayName: "Spoofed Name" }),
    }), f.options);
    assert.equal(malicious.status, 403);
  } finally { await f.close(); }
});

test("expiry, origin and chain scope are checked before changing a name", async () => {
  const f = await fixture();
  try {
    const challenge = await issue(f.options);
    const signature = await owner.signMessage({ message: challenge.message });
    assert.equal((await handleOnchainProfilePut(request("", "PUT", { nonce: challenge.nonce, signature }, "https://evil.example"), f.options)).status, 403);
    assert.equal((await handleOnchainProfilePut(request("", "PUT", { nonce: challenge.nonce, signature }), { ...f.options, scope: { ...SCOPE, chainId: 1 } })).status, 409);
    assert.equal((await handleOnchainProfilePut(request("", "PUT", { nonce: challenge.nonce, signature }), { ...f.options, ownership: { ...f.options.ownership!, getChainId: async () => 1 } })).status, 503);
    f.advance(PROFILE_CHALLENGE_LIFETIME_MS);
    assert.equal((await signAndSave(challenge, f.options)).status, 409);
  } finally { await f.close(); }
});

test("names are isolated by chain and contract; metadata failure never breaks score reads", async () => {
  const f = await fixture();
  try {
    assert.equal((await signAndSave(await issue(f.options), f.options)).status, 200);
    assert.equal((await getOnchainDisplayNames([owner.address], { ...f.options, scope: { ...SCOPE, contract: SMART } }))[owner.address.toLowerCase()], null);
    assert.deepEqual(await getOnchainDisplayNames([owner.address], { store: null }), {});
    assert.deepEqual(await getOnchainDisplayNames([owner.address], { ...f.options, store: { ...f.store, getNames: async () => { throw new Error("Offline"); } } as unknown as LocalOnchainProfileStore }), {});
  } finally { await f.close(); }
});

test("rejects malformed fields, unsafe names, oversized bodies and missing origins", async () => {
  const f = await fixture();
  try {
    const valid = { player: owner.address, signer: owner.address, displayName: "Runner" };
    for (const body of [{ ...valid, extra: true }, { ...valid, displayName: "moderator" }, { ...valid, player: "bad" }]) {
      assert.equal((await handleOnchainProfileChallenge(request("/challenge", "POST", body), f.options)).status, 400);
    }
    assert.equal((await handleOnchainProfileChallenge(request("/challenge", "POST", { ...valid, displayName: "a".repeat(5_000) }), f.options)).status, 413);
    const missingOrigin = new Request(`${ORIGIN}/api/onchain-profile/challenge`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(valid) });
    assert.equal((await handleOnchainProfileChallenge(missingOrigin, f.options)).status, 403);
    assert.equal((await handleOnchainProfilePut(request("", "PUT", { nonce: "x", signature: "0x" }), f.options)).status, 401);
  } finally { await f.close(); }
});

test("rate limits unauthenticated challenges by IP instead of claimed gameplay account", async () => {
  const f = await fixture();
  try {
    for (let i = 0; i < 15; i += 1) await issue(f.options, "Runner", owner.address, i % 2 ? owner.address : stranger.address);
    const limited = await handleOnchainProfileChallenge(request("/challenge", "POST", { player: owner.address, signer: owner.address, displayName: "Runner" }), f.options);
    assert.equal(limited.status, 429);
    f.advance(60_000);
    await issue(f.options);
  } finally { await f.close(); }
});

test("forged signatures and nonowners cannot consume a player's authenticated name allowance", async () => {
  const f = await fixture();
  try {
    const forged = await issue(f.options, "Forged Name", SMART, owner.address);
    for (let i = 0; i < 6; i += 1) assert.equal((await signAndSave(forged, f.options, stranger)).status, 401);
    const notOwner = await issue(f.options, "Not Owner", SMART, stranger.address);
    for (let i = 0; i < 6; i += 1) assert.equal((await signAndSave(notOwner, f.options, stranger)).status, 403);
    for (let i = 0; i < 5; i += 1) {
      const legitimate = await issue(f.options, `Owner Name ${i}`, SMART);
      assert.equal((await signAndSave(legitimate, f.options)).status, 200);
    }
    const limited = await issue(f.options, "One Too Many", SMART);
    assert.equal((await signAndSave(limited, f.options)).status, 429);
    assert.equal((await getOnchainDisplayNames([SMART], f.options))[SMART.toLowerCase()], "Owner Name 4");
  } finally { await f.close(); }
});

test("production fails closed without durable storage and supports existing Redis variables", () => {
  assert.equal(createOnchainProfileStore({ NODE_ENV: "production" }), null);
  assert.equal(createOnchainProfileStore({ NODE_ENV: "production", KV_REST_API_URL: "https://redis.example", KV_REST_API_TOKEN: "token", DELVEWORN_LEADERBOARD_NAMESPACE: "bad:namespace" }), null);
  assert.ok(createOnchainProfileStore({ NODE_ENV: "production", UPSTASH_REDIS_REST_URL: "https://redis.example", UPSTASH_REDIS_REST_TOKEN: "token" }) instanceof RedisOnchainProfileStore);
});

test("Redis saves consume nonce and update name in one scoped atomic operation", async () => {
  const commands: Array<Array<string | number>> = [];
  const store = new RedisOnchainProfileStore({ url: "https://redis.example", token: "secret", namespace: "test", fetcher: async (_url, init) => {
    const command = JSON.parse(String(init?.body)) as Array<string | number>; commands.push(command);
    return Response.json({ result: command[0] === "SET" ? "OK" : command[0] === "EVAL" ? 1 : null });
  } });
  const challenge = { ...SCOPE, nonce: "a".repeat(64), player: owner.address, signer: owner.address, displayName: "Runner", origin: ORIGIN, issuedAt: 1, expiresAt: 300001, previousRevision: null };
  await store.issue(challenge);
  assert.equal(await store.save(challenge), true);
  const save = commands.at(-1)!;
  assert.equal(save[0], "EVAL");
  assert.match(String(save[1]), /redis.call\('HSET'/);
  assert.match(String(save[1]), /redis.call\('DEL'/);
  assert.equal(save[2], 2);
  assert.match(String(save[3]), /dw:lb:ns:test:profile:v1:challenge:/);
  assert.match(String(save[4]), /50312:0x4444444444444444444444444444444444444444:names$/);
  assert.match(String(save[1]), /redis.call\('TIME'\)/);
  assert.match(String(save[1]), /revision~=ARGV\[4\]/);
});
