/** Keep provider payloads and signing data out of player-facing error messages. */
export function somniaSessionFailureMessage(error: unknown): string {
  const seen = new Set<unknown>();
  let current = error;
  let details = "";
  let pending = false;
  for (let depth = 0; depth < 6 && current && typeof current === "object" && !seen.has(current); depth++) {
    seen.add(current);
    const item = current as { code?: unknown; message?: unknown; shortMessage?: unknown; cause?: unknown };
    if (item.code === 4001 || item.code === "ACTION_REJECTED") {
      return "The MetaMask request was declined. Approve the temporary session when you are ready, or continue with standard MetaMask.";
    }
    pending ||= item.code === -32002;
    details += ` ${typeof item.message === "string" ? item.message : ""} ${typeof item.shortMessage === "string" ? item.shortMessage : ""}`;
    current = item.cause;
  }
  if (/user rejected|user denied|request rejected/i.test(details)) {
    return "The MetaMask request was declined. Approve the temporary session when you are ready, or continue with standard MetaMask.";
  }
  if (pending || /request already pending/i.test(details)) {
    return "MetaMask already has a pending request. Open MetaMask and finish that request before trying again.";
  }
  if (/account changed|provider is unavailable|no accounts available/i.test(details)) {
    return "The MetaMask connection changed. Reconnect the wallet you want to play with, then try again.";
  }
  if (/switch MetaMask|chain mismatch|chain does not match/i.test(details)) {
    return "Switch MetaMask to Somnia Shannon Testnet, then try again.";
  }
  if (/paymaster|sponsor|unauthorized|keys are invalid|client.?id|rate.limit|429/i.test(details)) {
    return "Popup-free play could not get sponsored network fees. Try again shortly, or continue with standard MetaMask and test STT from the faucet.";
  }
  return "The popup-free session could not be set up. Try again, or continue with standard MetaMask. Your onchain progress is kept.";
}
