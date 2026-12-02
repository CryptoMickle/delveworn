"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { GameLogo } from "../game-logo";
import { DungeonBattle, GameHud } from "../game-ui";
import { createPlayerFlow } from "../../neo-x/core/player-flow.mjs";
import { initialState, replay, step, MAX_ACTIONS, type Start, type State } from "./rules";
import { createTestWallet, selectT4Network, walletError, watchMetaMask, type WalletChoice } from "./wallet";
import "./player.css";

type Receipt = { kind: string; status: string; transactionHash: string; explorerUrl: string; playerNativeBalance: string; playerEntryPointDeposit: string };
type ChainRoom = { initialized: boolean; settled: boolean; seed: number; startHash: string; start: Start; result: State; unlockedRoom: number };
type Snapshot = {
  account: string | null; owner: string | null; busy: boolean; detached: boolean;
  room: ChainRoom | null; pending: { kind: string; hash: string; status: string } | null;
  recoveryPending: { kind: string; hash: string; status: string } | null;
  resolvedOperations: { kind: string; hash: string; status: string }[];
  session: { enabled: boolean; signerAvailable: boolean; expired: boolean; validUntil: string } | null;
  receipts: Receipt[];
};
type Manifest = Parameters<typeof createPlayerFlow>[0]["manifest"];
type Flow = ReturnType<typeof createPlayerFlow>;
const EMPTY: Snapshot = { account: null, owner: null, busy: false, detached: false, room: null, pending: null, recoveryPending: null, resolvedOperations: [], session: null, receipts: [] };
const EXPLORER = "https://xt4scan.ngd.network";
const short = (value: string) => `${value.slice(0, 6)}…${value.slice(-4)}`;
const kindLabel = (kind: string) => kind === "enable-session" ? "Session approval" : kind === "submit-room" ? "Room validation" : kind === "cancel-pending" ? "Pending-action cancellation" : "Session revocation";

async function rpc(method: string, params: unknown[], bundler: boolean) {
  const response = await fetch("/api/neo-x/rpc", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ method, params, bundler }, (_, value) => typeof value === "bigint" ? value.toString() : value),
  });
  const body = await response.json();
  if (!response.ok || body.error) throw new Error(body.error?.message ?? body.error ?? "The testnet service is unavailable.");
  return Object.hasOwn(body, "result") ? body.result : body;
}

function numericRoom(raw: unknown): ChainRoom | null {
  if (!raw || typeof raw !== "object") return null;
  const room = raw as ChainRoom;
  if (!room.initialized) return room;
  const start = Object.fromEntries(Object.entries(room.start).map(([k, v]) => [k, Number(v)])) as Start;
  const result = Object.fromEntries(Object.entries(room.result).map(([k, v]) => [k, Number(v)])) as State;
  return { ...room, seed: Number(room.seed), unlockedRoom: Number(room.unlockedRoom), start, result };
}
function actionLog(room: ChainRoom, actions: number[]) {
  let current = initialState(room.start, room.seed);
  const lines = ["The first test room is ready. Every move resolves locally until you submit the completed room."];
  for (const action of actions) {
    const next = step(current, room.start, action);
    lines.unshift(action === 3
      ? `Potion used. Health ${current.hp} → ${next.hp}.`
      : `${action === 2 ? "Storm" : "Attack"}: ${current.monsterHp - next.monsterHp} damage dealt, ${current.hp - next.hp} health lost.`);
    current = next;
  }
  return lines;
}

export default function NeoXPlayer({ allowSimulator }: { allowSimulator: boolean }) {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [wallet, setWallet] = useState<WalletChoice | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY);
  const [actions, setActions] = useState<number[]>([]);
  const [notice, setNotice] = useState("Loading test room configuration…");
  const [error, setError] = useState("");
  const [work, setWork] = useState("");
  const [qaVisible, setQaVisible] = useState(false);
  const [logReady, setLogReady] = useState(false);
  const flow = useRef<Flow | null>(null);
  const binding = useRef("");
  const busyRef = useRef(false);
  const mounted = useRef(true);
  const lifecycle = useRef<AbortController | null>(null);
  const combatKey = snapshot.account && snapshot.room?.initialized
    ? `delveworn:t4-combat-v1:${snapshot.account.toLowerCase()}:${snapshot.room.startHash}` : null;

  useEffect(() => {
    mounted.current = true;
    const stop = watchMetaMask(choice => setWallet(current => current?.simulator ? current : choice));
    const abort = new AbortController();
    lifecycle.current = abort;
    fetch("/api/neo-x/config", { signal: abort.signal }).then(async response => {
      if (!response.ok) throw new Error("Test room configuration is unavailable.");
      const value = await response.json();
      if (abort.signal.aborted) return;
      setManifest(value); setNotice("Connect a wallet to prepare your test room. Connecting does not approve a play session.");
      setQaVisible(allowSimulator && ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname) && new URLSearchParams(window.location.search).get("qa") === "1");
    }).catch(() => {
      if (abort.signal.aborted) return;
      setNotice("The test room is unavailable.");
      setError("Could not load the Neo X T4 configuration. Reload this page to try again.");
    });
    return () => { mounted.current = false; abort.abort(); stop(); flow.current?.destroy(); flow.current = null; };
  }, [allowSimulator]);

  const sessionExpiry = snapshot.session?.validUntil ? new Date(Number(snapshot.session.validUntil) * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

  const acceptSnapshot = (raw: unknown) => {
    if (!mounted.current) return;
    const state = raw as Snapshot;
    const room = numericRoom(state.room);
    setSnapshot({ ...state, room, receipts: state.receipts.filter(receipt => /^0x[0-9a-fA-F]{64}$/.test(receipt.transactionHash)) });
    if (!room?.initialized || !state.account) return;
    const nextBinding = `${state.account.toLowerCase()}:${room.startHash}`;
    if (binding.current === nextBinding) return;
    binding.current = nextBinding;
    try {
      const saved = sessionStorage.getItem(`delveworn:t4-combat-v1:${nextBinding}`);
      const recovered: unknown = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(recovered) || recovered.length > MAX_ACTIONS || !recovered.every(n => Number.isInteger(n) && n >= 1 && n <= 3)) throw new Error("Invalid saved combat log");
      const predicted = replay(room.start, room.seed, recovered);
      if (room.settled) {
        if (!saved) { setActions([]); setLogReady(false); return; }
        if (!Object.keys(predicted).every(key => predicted[key as keyof State] === room.result[key as keyof State])) {
          setActions([]); setLogReady(false); setError("The saved fight differs from the confirmed result. The game is showing the result read from the contract."); return;
        }
      }
      setActions(recovered); setLogReady(true);
    } catch {
      setLogReady(false); setError("The saved fight cannot be recovered safely in this tab. Revoke the session before starting a new test with another account.");
    }
  };

  const perform = async (label: string, task: () => Promise<unknown>, success?: string) => {
    if (busyRef.current) return;
    busyRef.current = true; setWork(label); setError(""); setNotice(label);
    try {
      await task();
      if (flow.current) acceptSnapshot(flow.current.getSnapshot());
      if (success && mounted.current) setNotice(success);
    } catch (e) {
      if (mounted.current) { setNotice("The action stopped. Check its status before trying again."); setError(walletError(e)); }
    } finally {
      busyRef.current = false;
      if (mounted.current) setWork("");
    }
  };

  const connect = () => perform("Connecting wallet and checking Neo X T4…", async () => {
    const signal = lifecycle.current?.signal;
    if (!wallet || !manifest || !signal) throw new Error("Wallet unavailable");
    await selectT4Network(wallet, signal);
    signal.throwIfAborted();
    flow.current?.destroy(); binding.current = ""; setLogReady(false);
    let connected = false;
    const next = createPlayerFlow({ request: rpc, provider: wallet.provider, manifest, storage: sessionStorage,
      onEvent: (event: { type: string; state?: unknown; kind?: string }) => {
        if (!connected || signal.aborted) return;
        if (event.type === "state") acceptSnapshot(event.state);
        if (event.type === "wallet-signature") setNotice(`Approve ${kindLabel(event.kind ?? "").toLowerCase()} in your wallet. Check the request before signing.`);
      },
    });
    flow.current = next;
    try {
      await next.connect();
      signal.throwIfAborted();
      connected = true;
      const state = next.getSnapshot();
      acceptSnapshot(state);
      setNotice(state.pending ? "Wallet connected. Check the pending action to continue." : "Wallet connected.");
    } catch (error) {
      next.destroy();
      if (flow.current === next) flow.current = null;
      if (!signal.aborted) setSnapshot(EMPTY);
      throw error;
    }
  });

  const room = snapshot.room;
  const result = room?.initialized ? room.settled ? room.result : logReady ? replay(room.start, room.seed, actions) : null : null;
  const busy = Boolean(work || snapshot.busy);
  const available = Boolean(snapshot.session?.enabled && snapshot.session.signerAvailable && !snapshot.session.expired && !snapshot.detached && !snapshot.pending);
  const canFight = Boolean(result && result.outcome === 0 && !room?.settled && available && !busy);
  const settledReceipt = snapshot.receipts.find(receipt => receipt.kind === "submit-room" && receipt.status === "confirmed");
  const needsRevoke = Boolean(snapshot.session?.enabled && (!snapshot.session.signerAvailable || snapshot.session.expired));
  const play = (action: number) => {
    if (!canFight || !room || !result || !combatKey) return;
    try {
      step(result, room.start, action);
      const next = [...actions, action];
      sessionStorage.setItem(combatKey, JSON.stringify(next));
      setActions(next); setError("");
    } catch { setError("This move could not be saved. The fight has not advanced."); }
  };

  return <main className="neo-player">
    <header className="neo-heading"><GameLogo /><p className="neo-eyebrow">NEO X T4 · ONE-ROOM PROTOTYPE</p><h1>A fight. Then a proof.</h1><p>Play the room at your own pace. Submit its action log once the fight is over.</p></header>
    {wallet?.simulator && <aside className="neo-simulator" role="note"><strong>Test wallet simulator</strong><span>Disposable owner key in this tab only. This checks the player interface, not MetaMask or a physical phone. Reloading loses this test wallet.</span></aside>}
    <section className="neo-progress" aria-label="Test room steps">
      {["Connect", "Approve session", "Fight", "Validate room"].map((label, i) => <div key={label} data-active={i === (room?.settled ? 3 : room?.initialized ? 2 : snapshot.account ? 1 : 0)}><span>{i + 1}</span>{label}</div>)}
    </section>
    <div className="neo-message" role="status" aria-live="polite">{notice}</div>
    {error && <p className="neo-error" role="alert">{error}</p>}
    {!snapshot.account || snapshot.detached ? <section className="neo-entry">
      <div className="neo-entry-art"><Image src="/assets/delveworn-tier2-party-hero.webp" alt="Delveworn dungeon creatures" fill unoptimized sizes="(min-width: 900px) 55vw, 100vw" priority /></div>
      <div className="neo-entry-copy"><p className="neo-eyebrow">THE DUNGEON AWAITS</p><h2>Enter the test room</h2><p>A temporary session lets you validate this room without another gameplay signature. Sponsored gas is required; the game will not fall back to spending your GAS.</p><button className="neo-primary" disabled={busy || !manifest || !wallet} onClick={connect}>{busy ? "Connecting…" : wallet?.simulator ? "Connect test wallet" : "Connect MetaMask"}</button>
        {!wallet && <p className="neo-wallet-help">MetaMask was not detected. On desktop, enable the extension. On mobile, open this page in the MetaMask app’s browser.</p>}
        {snapshot.detached && <p>The wallet account or network changed. Reconnect before continuing.</p>}
        <p className="neo-small">T4 testnet only. No purchases, token rewards or mainnet transactions.</p>
      </div>
    </section> : <>
      <section className="neo-wallet-panel" aria-label="Connected wallet and session">
        <div><span>WALLET OWNER</span><strong>{short(snapshot.owner!)}</strong></div><div><span>GAME ACCOUNT</span><a href={`${EXPLORER}/address/${snapshot.account}`} target="_blank" rel="noopener noreferrer">{short(snapshot.account)} ↗</a></div><div><span>PLAY SESSION</span><strong>{snapshot.session?.enabled ? snapshot.session.expired ? "Expired" : `Until ${sessionExpiry}` : "Not enabled"}</strong></div>
      </section>
      {snapshot.pending && <section className="neo-card"><h2>{snapshot.recoveryPending ? "Check the pending cancellation" : "Check the pending action"}</h2>
        <p>{snapshot.recoveryPending ? "The cancellation is awaiting confirmation. Check its status before taking another action." : "Its confirmation is not yet known. Check its status first. If it remains unresolved, you can approve a sponsored cancellation in your wallet."}</p>
        <button className="neo-primary" disabled={busy} onClick={() => perform("Checking the pending action…", () => flow.current!.reconcilePending(), "The pending action was checked against the chain.")}>Check pending action</button>
        {!snapshot.recoveryPending && <><p>A confirmed cancellation prevents the pending action from being included later. It cannot undo an action that already completed. The game will check the account again before continuing; an active play session can then be revoked separately.</p>
          <button className="neo-secondary" disabled={busy} onClick={() => perform("Preparing a sponsored cancellation for wallet approval…", () => flow.current!.cancelPending(), "The pending action was resolved against the chain. Account and session status have been refreshed.")}>Cancel pending action</button></>}
      </section>}
      {!snapshot.pending && snapshot.resolvedOperations.length > 0 && <p className="neo-small">A previous pending action can no longer be included. Its original outcome was not confirmed by a receipt; the game is using the current state read from the chain. Cancellation does not undo completed actions.</p>}
      {!snapshot.pending && !room?.settled && (!snapshot.session?.enabled || needsRevoke) && <section className="neo-card neo-permissions">
        <h2>{needsRevoke ? "Restore session access" : "Approve popup-free play"}</h2>
        {needsRevoke ? <p>The previous session is still enabled, but its local key is unavailable or expired. Revoke it before approving a replacement.</p> : <>
          <p>Your wallet approves a temporary play key for the separate game account shown above. Connecting your wallet alone does not enable this permission.</p>
          <ul>
            <li><strong>Game actions only.</strong> Submit this account’s room result on Neo X T4. No permission to transfer funds, approve token spending or change account access.</li>
            <li><strong>Up to two hours.</strong> A new session needs your wallet approval.</li>
            <li><strong>Sponsored fees.</strong> If sponsorship is unavailable, the game waits instead of charging you. You do not need to fund the game account.</li>
            <li><strong>Temporary key.</strong> It stays in this page’s memory and is lost when the page reloads. Reloading does not revoke the permission.</li>
          </ul>
          <p>MetaMask shows a string of letters and numbers (a hash), not this permission list. Only sign if you started this session request on this page.</p>
          <p className="neo-small">Room contract: <a href={`${EXPLORER}/address/${manifest!.contracts.RoomVerifier}`} target="_blank" rel="noopener noreferrer">{short(manifest!.contracts.RoomVerifier)} ↗</a>. This prototype and its permission rule have not had an independent security review.</p>
        </>}
        <p>Ending the session early needs your wallet approval and sponsorship. It may have to wait during an outage; the permission still expires at its set time.</p>
        <button className="neo-primary" disabled={busy} onClick={() => needsRevoke ? perform("Revoking the previous session…", () => flow.current!.revokeSession(), "Previous session revoked. You can approve a new session.") : perform("Preparing session approval…", () => flow.current!.enableSession(), "Session enabled. Your moves now resolve locally; submit when the room is complete.")}>{busy ? "Working…" : needsRevoke ? "Revoke previous session" : "Enable popup-free play"}</button>
      </section>}
      {result && room && <section className="neo-fight" aria-label="Neo X test room">
        <div className="neo-room-title"><h2>Room 1 · Grave Belle</h2><span>{room.settled ? "VERIFIED ONCHAIN" : result.outcome ? "AWAITING SUBMISSION" : "LOCAL COMBAT"}</span></div>
        <GameHud hp={result.hp} maxHp={room.start.maxHp} potions={result.potions} maxPotions={3} gold={result.gold} weaponLevel={room.start.weapon} weaponBonus={room.start.weapon * 2} armorLevel={room.start.armor} armorAbsorption={room.start.armor} armorReductionPercent={50} room={1} combatPotions={{ used: result.potionsUsed, limit: 2 }} />
        <DungeonBattle enemy={{ name: "Grave Belle", image: "/monsters/zombie-1-grave-belle.webp", hp: result.monsterHp, maxHp: room.start.monsterHp, incoming: "4–6", flavor: "Technically deceased. Socially still very active.", isBoss: false }} log={logReady ? actionLog(room, actions) : ["The confirmed room result was loaded from the contract."]} actions={<div className="neo-combat-actions" aria-label="Combat actions">
          <button disabled={!canFight} onClick={() => play(1)}><strong>Attack</strong><span>8–12 damage · 15% critical</span></button>
          <button disabled={!canFight} onClick={() => play(2)}><strong>Storm</strong><span>0–20 damage · take a chance</span></button>
          <button disabled={!canFight || result.hp === room.start.maxHp || result.potions === 0 || result.potionsUsed >= 2} onClick={() => play(3)}><strong>Use potion</strong><span>Heal 25 · half retaliation</span></button>
        </div>} />
        {result.outcome !== 0 && !room.settled && <section className="neo-card"><h2>{result.outcome === 1 ? "Room cleared. Validate the result." : "The run ended. Record the result."}</h2><p>{actions.length} moves are ready for the contract to replay. No new wallet signature is required while your session remains active.</p><button className="neo-primary" disabled={busy || !available} onClick={() => perform("Submitting the room and waiting for confirmation…", () => flow.current!.submitRoom(actions), "The contract confirmed the room result.")}>Validate room on Neo X</button></section>}
        {room.settled && <section className="neo-card neo-confirmed"><h2>Room result confirmed</h2><p>The contract replayed and stored the result. This prototype ends here; the remaining dungeon rooms are not implemented.</p>{settledReceipt && <a href={`${EXPLORER}/tx/${settledReceipt.transactionHash}`} target="_blank" rel="noopener noreferrer">View room-validation transaction ↗</a>}</section>}
      </section>}
      <section className="neo-session-controls"><button className="neo-secondary" disabled={busy} onClick={() => perform("Checking account and session status…", () => flow.current!.status(), "Account and session status checked.")}>Refresh status</button>{snapshot.session?.enabled && <button className="neo-secondary" disabled={busy || Boolean(snapshot.pending)} onClick={() => perform("Revoking play permission…", () => flow.current!.revokeSession(), "Play permission revoked onchain.")}>Revoke play session</button>}</section>
      {snapshot.receipts.length > 0 && <details className="neo-receipts"><summary>Transaction history ({snapshot.receipts.length})</summary><p className="neo-small">Receipts were checked against the chain when confirmed and saved in this tab. Open the transaction to inspect it independently.</p>{snapshot.receipts.map(receipt => <p key={receipt.transactionHash}><a href={`${EXPLORER}/tx/${receipt.transactionHash}`} target="_blank" rel="noopener noreferrer">{kindLabel(receipt.kind)} ↗</a><span>{receipt.status === "confirmed" ? "Confirmed" : "Execution failed"}{receipt.playerNativeBalance === "0" && receipt.playerEntryPointDeposit === "0" ? " · game account held 0 GAS" : ""}</span></p>)}</details>}
    </>}
    {qaVisible && !snapshot.account && <details className="neo-qa"><summary>Local test controls</summary><p>The test wallet simulator signs with a disposable key. It does not test MetaMask itself.</p><button className="neo-secondary" disabled={busy} onClick={() => perform("Creating disposable test wallet…", async () => setWallet(await createTestWallet()), "Test wallet simulator selected. Connect to start the test.")}>Use test wallet simulator</button></details>}
    <footer className="neo-footer">Experimental test room · fixed public seed · no VRF · no financial rewards.<br />This preview uses a limited combat ruleset; it is not the full Delveworn dungeon.</footer>
  </main>;
}
