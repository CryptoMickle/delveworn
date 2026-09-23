import { createConnector, injected, type Connector } from "wagmi";

export const METAMASK_EXTENSION_ID = "metaMask";
export const METAMASK_SDK_ID = "metaMaskSDK";
const METAMASK_RDNS = ["io.metamask", "io.metamask.mobile"];

export function isKnownMetaMaskConnector(connector?: { id?: string } | null) {
  return Boolean(connector?.id && [METAMASK_EXTENSION_ID, METAMASK_SDK_ID, ...METAMASK_RDNS].includes(connector.id));
}

/** Use the extension's EIP-1193 transport without starting an SDK/mobile session. */
export function metaMaskExtension() {
  return createConnector((config) => {
    const legacy = injected({ target: "metaMask" })(config);
    return {
      ...legacy,
      rdns: METAMASK_RDNS,
      async getProvider() {
        // Wagmi filters these announcements by our rdns. Legacy detection also
        // excludes other extensions that advertise MetaMask compatibility.
        return config.providers[0]?.provider ?? legacy.getProvider();
      },
    };
  });
}

export async function selectMetaMaskConnector<T extends Pick<Connector, "id" | "type" | "getProvider">>(
  connectors: readonly T[],
  current?: T | null,
): Promise<T | undefined> {
  // Keep an established transport when changing between the two play modes.
  if (current && isKnownMetaMaskConnector(current) && typeof current.getProvider === "function") return current;
  for (const connector of connectors) {
    if (connector.type === "injected" && isKnownMetaMaskConnector(connector) && await connector.getProvider()) {
      return connector;
    }
  }
  // No extension: retain MetaMask's mobile/QR connection flow. Do not start it
  // after an extension rejects a request or already has a pending prompt.
  return connectors.find(connector => connector.id === METAMASK_SDK_ID);
}

export function metaMaskConnectionFailureMessage(error: unknown): string {
  const seen = new Set<unknown>();
  const codes: number[] = [];
  let details = "";
  let current = error;
  for (let depth = 0; depth < 6 && current && typeof current === "object" && !seen.has(current); depth++) {
    seen.add(current);
    const item = current as { code?: unknown; name?: unknown; message?: unknown; shortMessage?: unknown; cause?: unknown };
    if (typeof item.code === "number" && Number.isSafeInteger(item.code)) codes.push(item.code);
    details += ` ${item.name} ${item.message} ${item.shortMessage}`;
    current = item.cause;
  }
  if (codes.includes(4001) || /user rejected|user denied|request rejected/i.test(details)) {
    return "MetaMask connection was cancelled. Select a wallet option when you are ready to connect.";
  }
  if (codes.includes(-32002) || /already pending|request pending/i.test(details)) {
    return "MetaMask already has a pending request. Open the MetaMask extension and finish or dismiss that request, then try again.";
  }
  if (/ConnectorAlreadyConnectedError|wallet connection changed/i.test(details)) {
    return "MetaMask's connection changed while reconnecting. Try connecting again to refresh the wallet status.";
  }
  if (/No authorized wallet account/i.test(details)) {
    return "MetaMask has no unlocked, connected account. Unlock MetaMask and allow this site to connect, then try again.";
  }
  if (/ProviderNotFound|provider.*unavailable/i.test(details)) {
    return "MetaMask was not detected. Enable and unlock the extension, or open this page in MetaMask's mobile browser.";
  }
  if (codes.includes(4902) || /SwitchChain|chain.*not configured/i.test(details)) {
    return "MetaMask could not switch networks. Select Somnia Shannon Testnet in MetaMask, then connect again.";
  }
  if (codes.includes(4900) || codes.includes(4901) || /network|disconnected|timeout|timed out/i.test(details)) {
    return "MetaMask could not reach the network. Check its connection to Somnia Shannon Testnet, then try again.";
  }
  // Never expose provider payloads, account data or signing requests in the UI.
  const code = codes.length ? ` Connection code: ${codes[codes.length - 1]}.` : "";
  return `MetaMask could not connect. Unlock the wallet and check for a pending request, then try again.${code}`;
}
