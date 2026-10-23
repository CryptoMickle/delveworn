import type { Hex } from "viem";
import { normalizeLeaderboardNickname } from "../leaderboard/core";

export type DisplayNameProfile = { enabled: boolean; player: string; displayName: string | null };

async function reply<T>(response: Response): Promise<T> {
  const body = await response.json();
  if (!response.ok) throw new Error(body.message ?? "The leaderboard name could not be saved. Try again.");
  return body as T;
}

export async function readDisplayName(player: string, signal?: AbortSignal): Promise<DisplayNameProfile> {
  return reply<DisplayNameProfile>(await fetch(`/api/onchain-profile?player=${encodeURIComponent(player)}`, {
    cache: "no-store", signal,
  }));
}

export async function saveDisplayName(options: {
  player: string;
  signer: string;
  displayName: string;
  signMessage: (message: string) => Promise<Hex>;
  fetcher?: typeof fetch;
  signal?: AbortSignal;
  onSigning?: () => void;
}) {
  const normalized = normalizeLeaderboardNickname(options.displayName.trim());
  if (normalized.nicknameHidden) throw new Error("Choose another name for the leaderboard.");
  const fetcher = options.fetcher ?? fetch;
  const challenge = await reply<{ nonce: string; message: string; expiresAt: string }>(await fetcher(
    "/api/onchain-profile/challenge", {
      method: "POST", headers: { "content-type": "application/json" }, cache: "no-store",
      signal: options.signal,
      body: JSON.stringify({ player: options.player, signer: options.signer, displayName: normalized.nickname ?? "" }),
    },
  ));
  options.signal?.throwIfAborted();
  options.onSigning?.();
  const signature = await options.signMessage(challenge.message);
  options.signal?.throwIfAborted();
  return reply<{ player: string; displayName: string | null }>(await fetcher("/api/onchain-profile", {
    method: "PUT", headers: { "content-type": "application/json" }, cache: "no-store", signal: options.signal,
    body: JSON.stringify({ nonce: challenge.nonce, signature }),
  }));
}
