import { randomUUID } from "node:crypto";
import { isAddress, parseEther, zeroAddress, type Address, type Hex } from "viem";
import { FAUCET_AMOUNT, FAUCET_CHAIN_ID, FAUCET_COOLDOWN_SECONDS, FAUCET_MIN_BALANCE, type FaucetReply } from "./policy";
import type { FaucetStore } from "./store.server";

export type FaucetChain = {
  chainId(): Promise<number>;
  balance(address: Address): Promise<bigint>;
  prepare(address: Address): Promise<{ hash: Hex; raw: Hex }>;
  broadcast(raw: Hex): Promise<void>;
  receipt(hash: Hex): Promise<"pending" | "success" | "reverted">;
};

type Claim = { hash?: Hex; retryAt: number };
type PendingTransfer = { hash: Hex; raw: Hex; recipient: Address };
export const unavailable = (): FaucetReply => ({ status: "unavailable", message: "The dungeon faucet is not available yet. Please try again later." });

export class FaucetService {
  constructor(private store: FaucetStore, private chain: FaucetChain, readonly funder: Address) {}

  async status(address?: Address): Promise<FaucetReply> {
    if (await this.chain.chainId() !== FAUCET_CHAIN_ID) return unavailable();
    if (address) {
      const stored = await this.store.get(`wallet:${address.toLowerCase()}`);
      if (stored) {
        const claim: Claim = JSON.parse(stored);
        if (claim.hash) {
          const receipt = await this.chain.receipt(claim.hash);
          if (receipt === "success") return { status: "confirmed", hash: claim.hash, retryAt: claim.retryAt, message: `${FAUCET_AMOUNT} STT received. You can enter the dungeon.` };
          if (receipt === "reverted") return { status: "limited", hash: claim.hash, retryAt: claim.retryAt, message: "The token transfer failed. No tokens were received. Please try again after the cooldown." };
          return { status: "pending", hash: claim.hash, retryAt: claim.retryAt, message: "Your token request is being checked on Somnia. You can stay here." };
        }
        return { status: "limited", retryAt: claim.retryAt, message: "A request was already made for this wallet. Please try again after the cooldown." };
      }
      if (await this.chain.balance(address) >= parseEther(FAUCET_MIN_BALANCE)) {
        return { status: "funded", message: "Your wallet already has STT for network fees. You can enter the dungeon." };
      }
    }
    if (await this.chain.balance(this.funder) < parseEther("0.3")) {
      return { status: "unavailable", message: "The dungeon faucet needs a refill. Please try again later." };
    }
    return { status: "ready", message: `${FAUCET_AMOUNT} STT for your network fees, directly to your connected wallet.` };
  }

  async claim(address: string, ipHash: string): Promise<FaucetReply> {
    if (!isAddress(address) || address.toLowerCase() === zeroAddress || address.toLowerCase() === this.funder.toLowerCase()) {
      return { status: "error", message: "Connect a valid wallet to receive test tokens." };
    }
    const recipient = address.toLowerCase() as Address;
    const lock = randomUUID();
    if (!await this.store.put("sender-lock", lock, 120, true)) {
      return { status: "limited", message: "The faucet is helping another adventurer. Try again in a moment." };
    }
    try {
      if (await this.chain.chainId() !== FAUCET_CHAIN_ID) return unavailable();
      // Check inside the shared sender lock: separate server instances cannot
      // race wallet cooldowns or sign competing transactions with one nonce.
      const pendingRecord = await this.store.get("sender-pending");
      if (pendingRecord) {
        const pending: PendingTransfer = JSON.parse(pendingRecord);
        if (await this.chain.receipt(pending.hash) === "pending") {
          // Retry the SAME signed transaction after an ambiguous RPC response.
          // Never allocate another nonce until this transfer has a receipt.
          try { await this.chain.broadcast(pending.raw); } catch { /* Keep the durable record. */ }
          return pending.recipient === recipient ? this.status(recipient)
            : { status: "limited", message: "The faucet is confirming another transfer. Try again in a moment." };
        }
        await this.store.remove("sender-pending", pendingRecord);
      }
      const status = await this.status(recipient);
      if (status.status !== "ready") return status;
      if (!await this.store.consume(`ip:${ipHash}`, 3, 3600)
        || !await this.store.consume("daily", 50, FAUCET_COOLDOWN_SECONDS)) {
        return { status: "limited", message: "The faucet has reached its request limit. Please try again later." };
      }
      const claim: Claim = { retryAt: Date.now() + FAUCET_COOLDOWN_SECONDS * 1000 };
      const key = `wallet:${recipient}`;
      const reservation = JSON.stringify(claim);
      if (!await this.store.put(key, reservation, FAUCET_COOLDOWN_SECONDS, true)) return this.status(recipient);
      let transaction: { hash: Hex; raw: Hex };
      try { transaction = await this.chain.prepare(recipient); }
      catch (error) {
        await this.store.remove(key, reservation);
        throw error;
      }
      claim.hash = transaction.hash;
      // Persist the signed transaction's hash BEFORE broadcasting. A lost RPC
      // response must never cause a second payout on the user's retry.
      if (!await this.store.put(key, JSON.stringify(claim), FAUCET_COOLDOWN_SECONDS)) return unavailable();
      // Keep the signed transaction longer than the wallet cooldown so a slow
      // or dropped RPC request cannot cause a competing transfer on restart.
      if (!await this.store.put("sender-pending", JSON.stringify({ ...transaction, recipient }), 7 * FAUCET_COOLDOWN_SECONDS)) return unavailable();
      if (await this.store.get("sender-lock") !== lock) return unavailable();
      try { await this.chain.broadcast(transaction.raw); } catch { /* Receipt may still arrive. */ }
      return this.status(recipient);
    } finally {
      await this.store.remove("sender-lock", lock).catch(() => undefined);
    }
  }
}
