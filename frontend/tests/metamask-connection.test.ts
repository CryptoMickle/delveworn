import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { createConfig, createConnector, http } from "wagmi";
import { connect } from "wagmi/actions";
import { defineChain, type EIP1193Provider } from "viem";
import { isKnownMetaMaskConnector, metaMaskConnectionFailureMessage, metaMaskExtension, selectMetaMaskConnector } from "../app/metamask-connection";

const address = "0x1111111111111111111111111111111111111111";
const chain = defineChain({ id: 50312, name: "Somnia Shannon Testnet", nativeCurrency: { name: "STT", symbol: "STT", decimals: 18 }, rpcUrls: { default: { http: ["https://rpc.invalid"] } } });

class Wallet extends EventEmitter {
  isMetaMask = true;
  chainId = "0xc488";
  requests: string[] = [];
  failure?: { code: number; message: string };
  async request({ method, params }: { method: string; params?: Array<{ chainId?: string }> }) {
    this.requests.push(method);
    if (method === "wallet_requestPermissions" || method === "eth_requestAccounts") {
      if (this.failure) throw this.failure;
    }
    if (method === "wallet_requestPermissions") return [{ caveats: [{ value: [address] }] }];
    if (method === "eth_accounts" || method === "eth_requestAccounts") return [address];
    if (method === "eth_chainId") return this.chainId;
    if (method === "wallet_switchEthereumChain") {
      this.chainId = params![0].chainId!;
      this.emit("chainChanged", this.chainId);
      return null;
    }
    // No signing, transactions, faucet claims or session permissions are allowed.
    throw new Error(`Unexpected wallet request: ${method}`);
  }
}

async function fixture(t: test.TestContext, options: { announce?: boolean; legacy?: boolean; unrelated?: boolean } = {}) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const wallet = new Wallet();
  const otherWallet = Object.assign(new Wallet(), { isRabby: true });
  const window = Object.assign(new EventTarget(), {
    ethereum: options.legacy ? { providers: [otherWallet, wallet] } : options.unrelated ? otherWallet : undefined,
  });
  Object.defineProperty(globalThis, "window", { configurable: true, value: window });
  if (options.announce) {
    window.addEventListener("eip6963:requestProvider", () => {
      window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: {
        info: { uuid: "synthetic-metamask", name: "MetaMask", rdns: "io.metamask", icon: "data:image/png;base64,AA==" },
        provider: wallet as unknown as EIP1193Provider,
      } }));
    });
  }
  let sdkCalls = 0;
  const sdk = createConnector(() => ({
    id: "metaMaskSDK", name: "MetaMask", type: "metaMask", rdns: ["io.metamask", "io.metamask.mobile"],
    async connect() { sdkCalls++; throw new Error("SDK connect must not run for extension users"); },
    async getProvider() { sdkCalls++; throw new Error("SDK must not be probed to select an extension"); },
    async getAccounts() { return []; }, async getChainId() { return chain.id; }, async isAuthorized() { return false; },
    async disconnect() {}, onAccountsChanged() {}, onChainChanged() {}, onDisconnect() {},
  }));
  const config = createConfig({ chains: [chain], connectors: [sdk, metaMaskExtension()], transports: { [chain.id]: http() }, storage: null, ssr: true });
  t.after(() => {
    config._internal.mipd?.destroy();
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else Reflect.deleteProperty(globalThis, "window");
  });
  await Promise.resolve();
  return { config, wallet, otherWallet, sdkCalls: () => sdkCalls };
}

test("EIP-6963 extension connects without the SDK even when window.ethereum is another wallet", async t => {
  const f = await fixture(t, { announce: true, unrelated: true });
  const connector = await selectMetaMaskConnector(f.config.connectors);
  assert.equal(connector?.id, "metaMask");
  assert.equal(await connector!.getProvider(), f.wallet);
  assert.equal(f.wallet.requests.length, 0, "selection must not prompt the wallet");
  const result = await connect(f.config, { connector: connector!, chainId: chain.id });
  assert.deepEqual(result.accounts, [address]);
  assert.equal(f.config.state.status, "connected");
  assert.equal(f.sdkCalls(), 0);
  assert.deepEqual(f.otherWallet.requests, []);
  assert.ok(f.wallet.requests.includes("wallet_requestPermissions"));
});

test("legacy MetaMask is selected from multiple providers and can switch to Shannon", async t => {
  const f = await fixture(t, { legacy: true });
  f.wallet.chainId = "0x1";
  const connector = await selectMetaMaskConnector(f.config.connectors);
  assert.equal(await connector!.getProvider(), f.wallet);
  const result = await connect(f.config, { connector: connector!, chainId: chain.id });
  assert.equal(result.chainId, chain.id);
  assert.ok(f.wallet.requests.includes("wallet_switchEthereumChain"));
  assert.equal(f.sdkCalls(), 0);
  assert.deepEqual(f.otherWallet.requests, []);
});

test("no MetaMask extension retains mobile SDK without probing it or choosing a compatible wallet", async t => {
  const f = await fixture(t, { unrelated: true });
  assert.equal((await selectMetaMaskConnector(f.config.connectors))?.id, "metaMaskSDK");
  assert.equal(f.sdkCalls(), 0);
  assert.deepEqual(f.otherWallet.requests, []);
  assert.equal(isKnownMetaMaskConnector({ id: "io.rabby" }), false);
});

test("rejected and pending extension connections do not retry through mobile or request signatures", async t => {
  const f = await fixture(t, { announce: true });
  for (const code of [4001, -32002]) {
    f.wallet.failure = { code, message: "synthetic rejection" };
    const connector = await selectMetaMaskConnector(f.config.connectors);
    await assert.rejects(connect(f.config, { connector: connector!, chainId: chain.id }));
    assert.equal(f.config.state.status, "disconnected");
    assert.equal(f.sdkCalls(), 0);
  }
  assert.deepEqual(f.wallet.requests, ["wallet_requestPermissions", "wallet_requestPermissions"]);
});

test("switching play mode keeps the already connected transport without re-probing", async () => {
  const current = { id: "metaMaskSDK", type: "metaMask", getProvider: async () => { throw new Error("must not probe"); } };
  assert.equal(await selectMetaMaskConnector([], current), current);
});

test("connection feedback explains nested rejections and never exposes provider payloads", () => {
  assert.match(metaMaskConnectionFailureMessage({ cause: { code: 4001 } }), /cancelled/);
  assert.match(metaMaskConnectionFailureMessage({ cause: { code: -32002 } }), /pending request/);
  assert.match(metaMaskConnectionFailureMessage({ name: "ProviderNotFoundError" }), /not detected/);
  assert.match(metaMaskConnectionFailureMessage({ cause: { code: 4902 } }), /switch networks/);
  assert.match(metaMaskConnectionFailureMessage({ code: 4900 }), /reach the network/);
  const error = { message: "private payload 0x1234", cause: { code: -32603 } };
  assert.match(metaMaskConnectionFailureMessage(error), /Connection code: -32603/);
  assert.doesNotMatch(metaMaskConnectionFailureMessage(error), /private payload|0x1234/);
});
