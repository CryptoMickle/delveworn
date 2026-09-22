export const FAUCET_CHAIN_ID = 50312;
export const FAUCET_AMOUNT = "0.2";
export const FAUCET_MIN_BALANCE = "0.05";
export const FAUCET_COOLDOWN_SECONDS = 86_400;

export type FaucetReply = {
  status: "ready" | "unavailable" | "funded" | "pending" | "confirmed" | "limited" | "error";
  message: string;
  hash?: `0x${string}`;
  retryAt?: number;
};
