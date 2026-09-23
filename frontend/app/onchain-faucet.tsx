"use client";

import { useEffect, useState } from "react";
import type { Address } from "viem";
import { activeDeployment, type DeploymentConfig } from "./chain-config";
import { FAUCET_AMOUNT, type FaucetReply } from "./faucet/policy";
import styles from "./onchain-faucet.module.css";

type Props = { address?: Address | null; onConnect?: () => void; busy?: boolean };
const temporarilyUnavailable: FaucetReply = { status: "unavailable", message: "The dungeon faucet is temporarily unavailable. Please try again later." };

export function OnchainFaucet(props: Props) {
  const deployment: DeploymentConfig = activeDeployment;
  if (!deployment.chain.testnet || !deployment.faucet) return null;
  return <FaucetPanel key={props.address || "disconnected"} {...props} />;
}

function FaucetPanel({ address, onConnect, busy = false }: Props) {
  const [reply, setReply] = useState<FaucetReply | null>(null);
  const [requesting, setRequesting] = useState(false);
  const url = `/api/faucet${address ? `?address=${encodeURIComponent(address)}` : ""}`;

  useEffect(() => {
    const controller = new AbortController();
    void fetch(url, { cache: "no-store", signal: controller.signal })
      .then(response => response.json()).then(setReply)
      .catch(() => { if (!controller.signal.aborted) setReply(temporarilyUnavailable); });
    return () => controller.abort();
  }, [url]);

  useEffect(() => {
    if (reply?.status !== "pending") return;
    const controller = new AbortController();
    let attempts = 0;
    const timer = setInterval(() => {
      if (++attempts >= 15) clearInterval(timer);
      void fetch(url, { cache: "no-store", signal: controller.signal })
        .then(response => response.json()).then(value => { if (value.status !== "unavailable") setReply(value); })
        .catch(() => undefined);
    }, 4_000);
    return () => { clearInterval(timer); controller.abort(); };
  }, [reply?.status, url]);

  useEffect(() => {
    if (reply?.status !== "limited" || !reply.retryAt) return;
    const timer = setTimeout(() => {
      void fetch(url, { cache: "no-store" }).then(response => response.json()).then(setReply).catch(() => setReply(temporarilyUnavailable));
    }, Math.max(1000, reply.retryAt - Date.now()));
    return () => clearTimeout(timer);
  }, [reply?.status, reply?.retryAt, url]);

  async function claim() {
    if (requesting || busy) return;
    setRequesting(true);
    try {
      const checkOnly = reply?.status === "pending" || reply?.status === "unavailable";
      if (!checkOnly && !address) return;
      const response = await fetch(checkOnly ? url : "/api/faucet", checkOnly
        ? { cache: "no-store" }
        : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address }) });
      setReply(await response.json());
    } catch { setReply({ status: "error", message: "The request could not be checked. Try again; an existing transfer will not be sent twice." }); }
    finally { setRequesting(false); }
  }

  const complete = reply?.status === "confirmed" || reply?.status === "funded";
  const coolingDown = reply?.status === "limited" && !!reply.retryAt;
  const unavailable = reply?.status === "unavailable";
  const disabled = busy || requesting || !reply || (address ? complete || coolingDown : !unavailable && !onConnect);
  return (
    <aside className={styles.faucet} aria-label="Somnia test token faucet">
      <div className={styles.heading}>
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12h16a6 6 0 0 1 6 6v2h-7v-2H4M12 12V6M8 6h8M4 9v12M23 24s-3 3-3 5a3 3 0 0 0 6 0c0-2-3-5-3-5Z" />
        </svg>
        <h3>The dungeon faucet</h3>
      </div>
      <p>Get {FAUCET_AMOUNT} STT here for your Somnia testnet fees. No need to leave the dungeon.</p>
      {address && <p className={styles.address}>To your wallet: {address.slice(0, 6)}…{address.slice(-4)}</p>}
      <button type="button" className={styles.claim} disabled={disabled} onClick={address || unavailable ? claim : onConnect}>
        {requesting ? "CHECKING YOUR REQUEST…" : !reply ? "CHECKING FAUCET…" : unavailable ? "CHECK FAUCET" : !address ? "CONNECT WALLET FOR TEST STT" : reply.status === "confirmed" ? "STT RECEIVED" : reply.status === "funded" ? "WALLET ALREADY HAS STT" : reply.status === "pending" ? "CHECK TRANSFER" : coolingDown ? "AVAILABLE AFTER COOLDOWN" : `GET ${FAUCET_AMOUNT} TEST STT`}
        <span aria-hidden="true">{complete ? "✓" : "↓"}</span>
      </button>
      <p className={styles.note} role="status">{!address && !unavailable && reply
        ? `First connect MetaMask, then select GET ${FAUCET_AMOUNT} TEST STT. Connecting does not start the game.`
        : reply?.message || "Checking availability…"}</p>
      {reply?.hash && <p className={styles.note}><a href={`${activeDeployment.explorerUrl.replace(/\/$/, "")}/tx/${reply.hash}`} target="_blank" rel="noreferrer" className="underline underline-offset-2">View faucet transfer ↗</a></p>}
      {coolingDown && <p className={styles.note}>Next request: {new Date(reply!.retryAt!).toLocaleString()}</p>}
      <p className={styles.note}>One refill per wallet every 24 hours, while supplies last. Test tokens have no real-world value.</p>
    </aside>
  );
}
