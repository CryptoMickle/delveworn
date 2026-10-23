import { getAddress, isAddress, type Address } from "viem";
import { normalizeLeaderboardNickname } from "../leaderboard/core";

export const PROFILE_CHALLENGE_LIFETIME_MS = 5 * 60 * 1_000;
export const PROFILE_MAX_REQUEST_BYTES = 4_096;

export class ProfileError extends Error {
  constructor(public readonly code: string, message: string, public readonly status = 400) {
    super(message);
    this.name = "ProfileError";
  }
}

export function profileAddress(value: unknown): Address {
  if (typeof value !== "string" || !isAddress(value)) {
    throw new ProfileError("invalid_address", "Choose a valid gameplay account and wallet.");
  }
  return getAddress(value);
}

export function profileDisplayName(value: unknown): string | null {
  if (typeof value !== "string") throw new ProfileError("invalid_name", "The display name must be text.");
  if (!value.trim()) return null;
  try {
    const normalized = normalizeLeaderboardNickname(value);
    if (normalized.nicknameHidden || !normalized.nickname) throw new Error("Name unavailable");
    return normalized.nickname;
  } catch {
    throw new ProfileError("invalid_name", "Use 2–20 letters, numbers, spaces, underscores or hyphens. Choose a name without reserved or offensive terms.");
  }
}

export type ProfileScope = { chainId: number; contract: Address };
export type ProfileChallenge = ProfileScope & {
  nonce: string;
  player: Address;
  signer: Address;
  displayName: string | null;
  origin: string;
  issuedAt: number;
  expiresAt: number;
  previousRevision: string | null;
};

export function profileScopeKey(scope: ProfileScope): string {
  return `${scope.chainId}:${scope.contract.toLowerCase()}`;
}

export function profileChallengeMessage(challenge: ProfileChallenge): string {
  return [
    "Delveworn leaderboard display name",
    "",
    challenge.displayName === null ? "Remove my public display name." : `Set my public display name to: ${challenge.displayName}`,
    "This signature only changes a name on Delveworn. It does not send a transaction or grant wallet permissions.",
    "",
    `Website: ${challenge.origin}`,
    `Chain ID: ${challenge.chainId}`,
    `Game contract: ${challenge.contract}`,
    `Gameplay account: ${challenge.player}`,
    `Signing wallet: ${challenge.signer}`,
    `Profile version: ${challenge.previousRevision ?? "first name"}`,
    `Nonce: ${challenge.nonce}`,
    `Issued at: ${new Date(challenge.issuedAt).toISOString()}`,
    `Expires at: ${new Date(challenge.expiresAt).toISOString()}`,
  ].join("\n");
}
