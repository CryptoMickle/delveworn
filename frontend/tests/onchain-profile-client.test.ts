import assert from "node:assert/strict";
import test from "node:test";
import { saveDisplayName } from "../app/onchain-profile/client";

const player = "0x1111111111111111111111111111111111111111";
const signer = "0x2222222222222222222222222222222222222222";
const signature = `0x${"11".repeat(65)}` as const;

test("name saving signs the server challenge with the owner and sends no transaction", async () => {
  const requests: Array<{ url: string; body: unknown }> = [];
  const fetcher = (async (url: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    requests.push({ url: String(url), body });
    return String(url).endsWith("/challenge")
      ? Response.json({ nonce: "nonce", message: "Bound owner name-change challenge", expiresAt: "2026-10-23T15:00:00Z" })
      : Response.json({ player, displayName: "Dungeon Walker" });
  }) as typeof fetch;
  const result = await saveDisplayName({
    player, signer, displayName: "  Dungeon   Walker  ", fetcher,
    signMessage: async message => { assert.equal(message, "Bound owner name-change challenge"); return signature; },
  });
  assert.equal(result.displayName, "Dungeon Walker");
  assert.deepEqual(requests, [
    { url: "/api/onchain-profile/challenge", body: { player, signer, displayName: "Dungeon Walker" } },
    { url: "/api/onchain-profile", body: { nonce: "nonce", signature } },
  ]);
});

test("wallet refusal or account-change guard never sends the name update", async () => {
  let calls = 0;
  await assert.rejects(saveDisplayName({
    player, signer, displayName: "Walker",
    fetcher: (async () => { calls += 1; return Response.json({ nonce: "nonce", message: "Sign name", expiresAt: "date" }); }) as typeof fetch,
    signMessage: async () => { throw new Error("Wallet changed"); },
  }), /Wallet changed/);
  assert.equal(calls, 1);
});

test("blank names can be removed and rejected names never prompt the wallet", async () => {
  let signed = 0;
  let challengeBody: unknown;
  const fetcher = (async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url).endsWith("/challenge")) {
      challengeBody = JSON.parse(String(init?.body));
      return Response.json({ nonce: "nonce", message: "Clear name", expiresAt: "date" });
    }
    return Response.json({ player, displayName: null });
  }) as typeof fetch;
  assert.equal((await saveDisplayName({ player, signer, displayName: "  ", fetcher,
    signMessage: async () => { signed += 1; return signature; } })).displayName, null);
  assert.deepEqual(challengeBody, { player, signer, displayName: "" });
  await assert.rejects(saveDisplayName({ player, signer, displayName: "admin", fetcher,
    signMessage: async () => { signed += 1; return signature; } }), /Choose another/);
  assert.equal(signed, 1);
});

test("unmounted or changed account flow aborts before a signature or update", async () => {
  const controller = new AbortController();
  let signed = false;
  let calls = 0;
  await assert.rejects(saveDisplayName({ player, signer, displayName: "Walker", signal: controller.signal,
    fetcher: (async () => { calls += 1; controller.abort(); return Response.json({ nonce: "nonce", message: "Sign", expiresAt: "date" }); }) as typeof fetch,
    signMessage: async () => { signed = true; return signature; },
  }), { name: "AbortError" });
  assert.equal(signed, false);
  assert.equal(calls, 1);
});
