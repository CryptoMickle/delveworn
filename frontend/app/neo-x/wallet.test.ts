import assert from "node:assert/strict";
import test from "node:test";
import { recoverMessageAddress } from "viem";
import { assertMetaMaskSelection, createTestWallet, T4_CHAIN_HEX, walletError, watchMetaMask, type WalletChoice } from "./wallet";

function withWalletWindow(ethereum: object | undefined, run: (target: EventTarget) => void) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, "window");
  const target = Object.assign(new EventTarget(), { ethereum });
  Object.defineProperty(globalThis, "window", { value: target, configurable: true });
  try { run(target); }
  finally {
    if (prior) Object.defineProperty(globalThis, "window", prior);
    else Reflect.deleteProperty(globalThis, "window");
  }
}

test("MetaMask announcement cannot be overwritten by an OKX-compatible legacy provider", async () => {
  const requested: string[] = [];
  const metaMask = { isMetaMask: true, request: async () => { requested.push("metamask"); return []; } };
  // Some wallets advertise MetaMask compatibility. No vendor-specific flag is
  // needed to reproduce the old bug: isMetaMask alone must not select a wallet.
  const okx = { isMetaMask: true, request: async () => { requested.push("okx"); return []; } };
  let selected: WalletChoice | undefined;
  withWalletWindow(okx, target => {
    target.addEventListener("eip6963:requestProvider", () => {
      target.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: {
        info: { rdns: "io.metamask", name: "MetaMask" }, provider: metaMask,
      } }));
    });
    const stop = watchMetaMask(choice => { selected = choice; });
    assert.equal(selected?.provider, metaMask);
    stop();
  });
  await selected!.provider.request({ method: "eth_requestAccounts" });
  assert.deepEqual(requested, ["metamask"]);
});

test("legacy isMetaMask flags alone do not make OKX selectable as MetaMask", () => {
  const okx = { isMetaMask: true, request: async () => [] };
  withWalletWindow({ ...okx, providers: [okx] }, () => {
    const choices: WalletChoice[] = [];
    const stop = watchMetaMask(choice => choices.push(choice));
    assert.equal(choices.length, 0);
    stop();
  });
});

test("OKX announcements and known OKX flags are rejected before any wallet request", () => {
  let calls = 0;
  const provider = { isMetaMask: true, isOkxWallet: true, request: async () => { calls++; return []; } };
  withWalletWindow(provider, target => {
    const choices: WalletChoice[] = [];
    const stop = watchMetaMask(choice => choices.push(choice));
    for (const rdns of ["com.okex.wallet", "io.metamask"]) {
      target.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { rdns }, provider } }));
    }
    assert.equal(choices.length, 0);
    assert.equal(calls, 0);
    stop();
  });
  assert.throws(() => assertMetaMaskSelection({ name: "MetaMask", rdns: "io.metamask", provider }), /METAMASK_PROVIDER_NOT_SELECTED/);
  assert.equal(calls, 0);
});

test("late announcements preserve the selected MetaMask provider and duplicate events are ignored", () => {
  const provider = { request: async () => [] };
  const other = { request: async () => [] };
  withWalletWindow(undefined, target => {
    const choices: WalletChoice[] = [];
    const stop = watchMetaMask(choice => choices.push(choice));
    for (const [rdns, candidate] of [["com.okex.wallet", other], ["io.metamask", provider], ["io.metamask", provider], ["io.metamask.mobile", other]] as const) {
      target.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { rdns }, provider: candidate } }));
    }
    assert.equal(choices.length, 1);
    assert.equal(choices[0].provider, provider);
    assert.equal(choices[0].rdns, "io.metamask");
    assert.doesNotThrow(() => assertMetaMaskSelection(choices[0]));
    stop();
  });
});

test("stale unqualified provider choices cannot reach the connection request", () => {
  const provider = { isMetaMask: true, request: async () => [] };
  assert.throws(() => assertMetaMaskSelection({ name: "MetaMask", provider }), /METAMASK_PROVIDER_NOT_SELECTED/);
  assert.match(walletError(new Error("METAMASK_PROVIDER_NOT_SELECTED")), /No other wallet/);
});

test("explicit QA wallet is disposable, T4 only and rejects unsupported transfers", async () => {
  const first = await createTestWallet();
  const second = await createTestWallet();
  const accounts = await first.provider.request({ method: "eth_accounts" }) as string[];
  assert.notDeepEqual(accounts, await second.provider.request({ method: "eth_accounts" }));
  assert.equal(first.name, "Test wallet simulator");
  assert.equal(first.simulator, true);
  assert.equal(await first.provider.request({ method: "eth_chainId" }), T4_CHAIN_HEX);
  await assert.rejects(first.provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0xba93" }] }));
  await assert.rejects(first.provider.request({ method: "eth_sendTransaction", params: [{ to: accounts[0], value: "0x1" }] }));
  const message = `0x${"42".repeat(32)}` as const;
  const signature = await first.provider.request({ method: "personal_sign", params: [message, accounts[0]] }) as `0x${string}`;
  assert.equal((await recoverMessageAddress({ message: { raw: message }, signature })).toLowerCase(), accounts[0].toLowerCase());
  await assert.rejects(first.provider.request({ method: "personal_sign", params: [message, "0x0000000000000000000000000000000000000001"] }));
});

test("wallet discovery requests announcements but never requests accounts or a signature", () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, "window");
  const target = new EventTarget();
  Object.defineProperty(globalThis, "window", { value: target, configurable: true });
  let requests = 0;
  let announcements = 0;
  const choices: WalletChoice[] = [];
  target.addEventListener("eip6963:requestProvider", () => announcements++);
  const provider = { request: async () => { requests++; return []; } };
  const stop = watchMetaMask(choice => choices.push(choice));
  target.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { rdns: "example.other" }, provider } }));
  assert.equal(choices.length, 0);
  target.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { rdns: "io.metamask" }, provider } }));
  assert.equal(choices.length, 1);
  assert.equal(requests, 0);
  assert.equal(announcements, 1);
  stop();
  target.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { rdns: "io.metamask" }, provider } }));
  assert.equal(choices.length, 1);
  if (prior) Object.defineProperty(globalThis, "window", prior);
  else Reflect.deleteProperty(globalThis, "window");
});

test("player errors do not leak provider payloads and retain pending-action guard", () => {
  assert.match(walletError({ code: 4001 }), /cancelled/);
  assert.match(walletError({ code: -32002 }), /already open/);
  assert.match(walletError(new Error("UNRESOLVED_OPERATION_CHECK_STATUS")), /pending|confirmation/i);
  assert.match(walletError(new Error("PAYMASTER_UNAVAILABLE")), /will not switch/);
  assert.doesNotMatch(walletError(new Error("secret 0x123privatepayload")), /123private/);
});
