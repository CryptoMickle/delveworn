import type { Address } from "viem";
import { activeDeployment } from "./chain-config";
import { isKnownMetaMaskConnector } from "./metamask-connection";

export const SESSION_DURATION_SECONDS = 8 * 60 * 60;
export const SESSION_PERMISSION_VERSION = "4";

export const RISE_WALLET_CONNECTOR_ID = "com.risechain.wallet";
export const METAMASK_CONNECTOR_ID = "metaMaskSDK";
export const METAMASK_CONNECTOR_NAME = "MetaMask";

export function activeInstantPlayProvider() {
  return activeDeployment.wallet.instantPlayProvider;
}

export function supportsInstantPlay() {
  return Boolean(
    activeDeployment.wallet.sessionKeys &&
      activeDeployment.wallet.instantPlayProvider
  );
}

export function supportsThirdwebSessionKeys() {
  return (
    activeDeployment.wallet.sessionKeys &&
    activeDeployment.wallet.instantPlayProvider === "thirdweb-erc4337"
  );
}

export function isRiseWalletConnector(connector?: {
  id?: string;
  name?: string;
} | null) {
  return (
    activeDeployment.wallet.riseWallet &&
    activeDeployment.wallet.instantPlayProvider === "rise-wallet" &&
    connector?.id === RISE_WALLET_CONNECTOR_ID
  );
}

export function isMetaMaskConnector(connector?: {
  id?: string;
  name?: string;
} | null) {
  return (
    activeDeployment.wallet.metaMask &&
    isKnownMetaMaskConnector(connector)
  );
}

export function shouldRequestInstantPlayApproval({
  isConnected,
  connectedAddress,
  isRiseWallet,
  hasSession,
  isMetaMask,
  somniaSessionMode,
  hasSomniaSession,
}: {
  isConnected: boolean;
  connectedAddress?: Address | null;
  isRiseWallet: boolean;
  hasSession: boolean;
  isMetaMask: boolean;
  somniaSessionMode: boolean;
  hasSomniaSession: boolean;
}) {
  if (!isConnected || !connectedAddress) return false;

  return (
    (isRiseWallet && !hasSession) ||
    (isMetaMask && somniaSessionMode && !hasSomniaSession)
  );
}

export function sessionStorageKey(address: Address) {
  return `rise_dungeon_${activeDeployment.key}_${activeDeployment.dungeonAddress.toLowerCase()}_${address.toLowerCase()}_session_v${SESSION_PERMISSION_VERSION}_key`;
}
