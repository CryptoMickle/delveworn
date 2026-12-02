import assert from "node:assert/strict";
import test from "node:test";
import { selectT4Network, T4_CHAIN_HEX, walletError, type WalletChoice, type WalletRequest } from "../app/neo-x/wallet";

function mockMetaMask(request: (args: WalletRequest) => Promise<unknown>): WalletChoice {
  return { name: "MetaMask", rdns: "io.metamask", provider: { request } };
}

test("selecting an already active T4 network only reads the current chain", async () => {
  const methods: string[] = [];
  await selectT4Network(mockMetaMask(async ({ method }) => {
    methods.push(method);
    return T4_CHAIN_HEX;
  }), new AbortController().signal);
  assert.deepEqual(methods, ["eth_chainId"]);
});

for (const selectsAfterAdd of [true, false]) {
  test(`adding T4 handles a wallet that ${selectsAfterAdd ? "switches automatically" : "requires a separate switch"}`, async () => {
    let chainId = "0x1";
    let added = false;
    let switches = 0;
    const wallet = mockMetaMask(async ({ method, params }) => {
      if (method === "eth_chainId") return chainId;
      if (method === "wallet_addEthereumChain") {
        const chain = (params as [{ chainId: string; rpcUrls: string[] }])[0];
        assert.equal(chain.chainId, T4_CHAIN_HEX);
        assert.deepEqual(chain.rpcUrls, ["https://neoxt4seed1.ngd.network"]);
        added = true;
        if (selectsAfterAdd) chainId = T4_CHAIN_HEX;
        return null;
      }
      assert.equal(method, "wallet_switchEthereumChain");
      switches++;
      if (!added) throw { code: -32603, data: { originalError: { code: 4902 } } };
      chainId = T4_CHAIN_HEX;
      return null;
    });
    await selectT4Network(wallet, new AbortController().signal);
    assert.equal(chainId, T4_CHAIN_HEX);
    assert.equal(switches, selectsAfterAdd ? 1 : 2);
  });
}

test("a rejected network switch cannot open a second approval", async () => {
  const methods: string[] = [];
  const wallet = mockMetaMask(async ({ method }) => {
    methods.push(method);
    if (method === "eth_chainId") return "0x1";
    throw { code: 4001, data: { originalError: { code: 4902 } } };
  });
  await assert.rejects(selectT4Network(wallet, new AbortController().signal), { code: 4001 });
  assert.deepEqual(methods, ["eth_chainId", "wallet_switchEthereumChain"]);
});

test("leaving the preview while a network request is open stops subsequent wallet prompts", async () => {
  const controller = new AbortController();
  const methods: string[] = [];
  const wallet = mockMetaMask(async ({ method }) => {
    methods.push(method);
    if (method === "eth_chainId") return "0x1";
    controller.abort();
    throw { code: 4902 };
  });
  await assert.rejects(selectT4Network(wallet, controller.signal), { name: "AbortError" });
  assert.deepEqual(methods, ["eth_chainId", "wallet_switchEthereumChain"]);
});

test("a switch that leaves the wallet on the old network cannot start the room flow", async () => {
  const wallet = mockMetaMask(async ({ method }) => method === "eth_chainId" ? "0x1" : null);
  await assert.rejects(selectT4Network(wallet, new AbortController().signal), /WALLET_WRONG_NETWORK/);
});

test("distinguish declined sponsorship, denied storage and an actual MetaMask cancellation", () => {
  assert.match(walletError(new Error("Paymaster rejected operation")), /Sponsored gas/);
  assert.match(walletError(new Error("Session storage access denied")), /Browser storage/);
  assert.match(walletError(new Error("WALLET_CHANGED_RECONNECT")), /Reconnect/);
  assert.match(walletError({ code: 4001 }), /cancelled the wallet request/);
});
