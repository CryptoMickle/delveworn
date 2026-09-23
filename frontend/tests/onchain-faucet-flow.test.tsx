import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script, createContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { getAddress } from "viem";
import { createConfig, createConnector, http } from "wagmi";
import { connect, getConnection } from "wagmi/actions";
import { connectOrReuseWallet } from "../app/wallet-connection";

const owner = getAddress("0x1111111111111111111111111111111111111111");
const otherOwner = getAddress("0x2222222222222222222222222222222222222222");

// Execute the production event handler and wallet effect with isolated wallet
// and state boundaries. This catches navigation caused by Wagmi's connection
// notification, including when it arrives before connect() resolves.
function pageFlow() {
  const file = ts.createSourceFile("onchain-game.tsx", readFileSync(new URL("../app/onchain-game.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let handler = "";
  let walletEffect = "";
  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === "connectWallet") handler = node.getText(file);
    if (ts.isCallExpression(node) && node.expression.getText(file) === "useEffect" && node.arguments[0]?.getText(file).includes("const shouldRestoreSomniaSession")) walletEffect = node.arguments[0].getText(file);
    ts.forEachChild(node, visit);
  };
  visit(file);
  assert.ok(handler && walletEffect);
  const events: string[] = [];
  const config = createConfig({
    chains: [{ id: 50312, name: "Test", nativeCurrency: { name: "STT", symbol: "STT", decimals: 18 }, rpcUrls: { default: { http: ["https://rpc.invalid"] } } }],
    storage: null, multiInjectedProviderDiscovery: false, transports: { 50312: http() },
    connectors: [createConnector(() => ({
      id: "metaMask", name: "MetaMask", type: "injected",
      async connect({ chainId = 50312 }: { chainId?: number } = {}) { return { accounts: [owner] as never, chainId }; },
      async getAccounts() { return [owner]; }, async getChainId() { return 50312; },
      async getProvider() { return {}; }, async isAuthorized() { return true; },
      async disconnect() {}, onAccountsChanged() {}, onChainChanged() {}, onDisconnect() {},
    }))],
  });
  const connector = config.connectors[0];
  const state = { entrance: false, loading: false, connectedAddress: null as string | null, message: "", pending: false };
  let reject = false;
  const context = createContext({
    console: { error() {} }, getAddress, isConnected: false, wagmiAddress: undefined, connector,
    wagmiConfig: config, getConnection, connectOrReuseWallet,
    connectors: [connector], ACTIVE_CHAIN_ID: 50312, RISE_WALLET_CONNECTOR_ID: "com.risechain.wallet",
    walletControlsBusy: false, walletTransitionLockRef: { current: false }, faucetEntryIntentRef: { current: false },
    somniaModeIntentRef: { current: null }, connectedAddressRef: { current: null },
    setWalletTransitionPending: (value: boolean) => { state.pending = value; },
    setFaucetEntryOpen: (value: boolean) => { state.entrance = value; },
    setLoading: (value: boolean) => { state.loading = value; },
    setWalletMessage: (value: string) => { state.message = value; },
    setConnectedAddress: (value: string | null) => { state.connectedAddress = value; },
    setPlayer() {}, setSomniaSessionHandle() {}, setSomniaSessionModeEnabled() {},
    setSessionPrivateKey() {}, setSessionPublicKey() {}, setSessionAuthorized() {}, clearWalletView() {},
    selectWalletView() {}, setSomniaSessionMode: () => events.push("remember-mode"),
    supportsThirdwebSessionKeys: () => true, supportsInstantPlay: () => true,
    isMetaMaskConnector: () => true, isRiseWalletConnector: () => false,
    // A previously remembered popup-free choice must not override a faucet visit.
    wantsSomniaSessionMode: () => true,
    restoreSomniaInstantPlay: async () => { events.push("restore-session"); state.loading = false; },
    loadPlayer: async () => { events.push("load-game"); state.loading = false; },
    selectMetaMaskConnector: async () => connector,
    metaMaskConnectionFailureMessage: () => "Connection cancelled",
    connectMutation: { mutateAsync: async () => {
      events.push("connect");
      if (reject) throw new Error("cancelled");
      await connect(config, { connector, chainId: 50312 });
      context.isConnected = true;
      context.wagmiAddress = owner;
      context.onWalletChange();
      return { accounts: [owner], chainId: 50312 };
    } },
  });
  const compiled = ts.transpileModule(`${handler}\nvar onWalletChange = ${walletEffect};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  new Script(compiled).runInContext(context);
  return { state, events, context, rejectConnection: () => { reject = true; },
    connect: (mode = "metamask", purpose = "play") => context.connectWallet(mode, purpose) as Promise<void> };
}

test("faucet connection stays at the entrance even with an existing run or remembered session", async () => {
  const flow = pageFlow();
  await flow.connect("metamask", "faucet");
  assert.deepEqual(flow.events, ["connect"]);
  assert.equal(flow.state.entrance, true);
  assert.equal(flow.state.loading, false);
  assert.equal(flow.state.connectedAddress, null, "do not select an onchain player during a faucet visit");
  assert.equal(flow.context.wagmiAddress, owner, "the connected owner is available to the faucet");
  assert.equal(flow.state.pending, false);
  flow.context.wagmiAddress = otherOwner;
  flow.context.onWalletChange();
  assert.deepEqual(flow.events, ["connect"], "changing accounts must still stay at the faucet");
});

test("after faucet connection an explicit play choice reuses the wallet and opens the selected mode", async () => {
  for (const mode of ["metamask", "somnia-session"]) {
    const flow = pageFlow();
    await flow.connect("metamask", "faucet");
    await flow.connect(mode);
    assert.equal(flow.state.entrance, false);
    assert.equal(flow.events.filter(event => event === "connect").length, 1);
    assert.ok(flow.events.includes(mode === "metamask" ? "load-game" : "restore-session"));
    assert.equal(flow.events.includes(mode === "metamask" ? "restore-session" : "load-game"), false);
  }
});

test("a stale disconnected render does not reconnect an already connected faucet wallet", async () => {
  const flow = pageFlow();
  await flow.connect("metamask", "faucet");
  flow.context.isConnected = false;
  flow.context.wagmiAddress = undefined;
  await flow.connect("metamask", "faucet");
  assert.deepEqual(flow.events, ["connect"]);
  assert.equal(flow.state.message, "");
  assert.equal(flow.state.entrance, true);
});

test("declined faucet connection leaves the entrance available for retry and never loads gameplay", async () => {
  const flow = pageFlow();
  flow.rejectConnection();
  await flow.connect("metamask", "faucet");
  assert.deepEqual(flow.events, ["connect"]);
  assert.equal(flow.state.message, "Connection cancelled");
  assert.equal(flow.state.pending, false);
  assert.equal(flow.context.walletTransitionLockRef.current, false);
  assert.equal(flow.state.entrance, true);
});

test("normal play connection still loads the chosen player", async () => {
  const flow = pageFlow();
  await flow.connect();
  assert.deepEqual(flow.events, ["connect", "load-game"]);
  assert.equal(flow.state.entrance, false);
});

type Button = ReactElement<{ children?: ReactNode; onClick?: () => Promise<void> | void; disabled?: boolean }>;
function findButton(node: ReactNode): Button | undefined {
  let found: Button | undefined;
  Children.forEach(node, child => {
    if (found || !isValidElement<{ children?: ReactNode }>(child)) return;
    found = child.type === "button" ? child as Button : findButton(child.props.children);
  });
  return found;
}

// Render and invoke the real faucet panel. Network is stubbed; no test token
// payout or wallet signature is sent by these tests.
function faucetPanel(address?: string, status = "ready") {
  const text = readFileSync(new URL("../app/onchain-faucet.tsx", import.meta.url), "utf8");
  const file = ts.createSourceFile("onchain-faucet.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const panel = file.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === "FaucetPanel");
  assert.ok(panel);
  let stateIndex = 0;
  const response = { status, message: "Synthetic faucet status", hash: status === "confirmed" ? `0x${"ab".repeat(32)}` : undefined };
  const states: unknown[] = [response, false];
  const requests: Array<{ url: string; options: { method?: string; body?: string } }> = [];
  let connections = 0;
  const context = createContext({
    exports: {},
    require: () => jsx,
    useState: () => { const index = stateIndex++; return [states[index], (value: unknown) => { states[index] = value; }]; },
    useEffect() {}, FAUCET_AMOUNT: "0.2", styles: {}, activeDeployment: { explorerUrl: "https://shannon-explorer.somnia.network/" },
    fetch: async (url: string, options: { method?: string; body?: string }) => {
      requests.push({ url, options });
      return { json: async () => ({ status: "confirmed", message: "0.2 STT received" }) };
    },
  });
  const compiled = ts.transpileModule(panel.getText(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  new Script(compiled).runInContext(context);
  const element = context.FaucetPanel({ address, onConnect: () => { connections++; } }) as ReactNode;
  return { button: findButton(element)!, markup: renderToStaticMarkup(element), requests, states, connections: () => connections };
}

test("disconnected faucet only connects; the connected claim sends tokens to the wallet address", async () => {
  const disconnected = faucetPanel();
  assert.match(disconnected.markup, /then select GET 0.2 TEST STT/);
  await disconnected.button.props.onClick!();
  assert.equal(disconnected.connections(), 1);
  assert.equal(disconnected.requests.length, 0);

  const connected = faucetPanel(owner);
  assert.match(connected.markup, /GET 0.2 TEST STT/);
  await connected.button.props.onClick!();
  assert.deepEqual(connected.requests.map(request => [request.url, request.options.method, JSON.parse(request.options.body!).address]), [["/api/faucet", "POST", owner]]);
  assert.equal((connected.states[0] as { status: string }).status, "confirmed");
});

test("confirmed faucet shows the transfer link and prevents another claim; funded wallets do not claim", () => {
  const confirmed = faucetPanel(owner, "confirmed");
  assert.equal(confirmed.button.props.disabled, true);
  assert.match(confirmed.markup, /shannon-explorer.somnia.network\/tx\/0xabab/);
  assert.match(confirmed.markup, /View faucet transfer/);
  assert.match(confirmed.markup, /STT RECEIVED/);
  const funded = faucetPanel(owner, "funded");
  assert.equal(funded.button.props.disabled, true);
  assert.match(funded.markup, /WALLET ALREADY HAS STT/);
  assert.doesNotMatch(funded.markup, /STT RECEIVED|View faucet transfer/);
});
