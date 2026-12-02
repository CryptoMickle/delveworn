export const T4_CHAIN_ID = 12227332;
export const T4_CHAIN_HEX = `0x${T4_CHAIN_ID.toString(16)}`;
export type WalletRequest = { method: string; params?: readonly unknown[] | object };
export type WalletProvider = {
  request(args: WalletRequest): Promise<unknown>;
  isMetaMask?: boolean;
  isOkxWallet?: boolean;
  isOKExWallet?: boolean;
  isOKXWallet?: boolean;
  providers?: WalletProvider[];
  on?(event: string, handler: (...args: unknown[]) => void): void;
  removeListener?(event: string, handler: (...args: unknown[]) => void): void;
};
export type WalletChoice = { name: string; provider: WalletProvider; rdns?: string; simulator?: boolean };

const METAMASK_RDNS = new Set(["io.metamask", "io.metamask.mobile"]);
const isOtherWallet = (provider: WalletProvider) => Boolean(provider.isOkxWallet || provider.isOKExWallet || provider.isOKXWallet);

export function assertMetaMaskSelection(choice: WalletChoice): void {
  if (choice.simulator) return;
  if (!choice.rdns || !METAMASK_RDNS.has(choice.rdns) || isOtherWallet(choice.provider)) {
    throw new Error("METAMASK_PROVIDER_NOT_SELECTED");
  }
}

export function watchMetaMask(onWallet: (choice: WalletChoice) => void): () => void {
  let selected: WalletProvider | undefined;
  const announce = (event: Event) => {
    const detail = (event as CustomEvent<{ info?: { rdns?: string; name?: string }; provider?: WalletProvider }>).detail;
    if (selected || !detail?.provider || typeof detail.provider.request !== "function" ||
      !detail.info?.rdns || !METAMASK_RDNS.has(detail.info.rdns) || isOtherWallet(detail.provider)) return;
    selected = detail.provider;
    onWallet({ name: "MetaMask", provider: detail.provider, rdns: detail.info.rdns });
  };
  window.addEventListener("eip6963:announceProvider", announce);
  window.dispatchEvent(new Event("eip6963:requestProvider"));
  // Do not fall back to window.ethereum or isMetaMask. Other extensions can own
  // that shared object and advertise MetaMask compatibility (including OKX).
  return () => window.removeEventListener("eip6963:announceProvider", announce);
}

export async function selectT4Network(choice: WalletChoice, signal: AbortSignal): Promise<void> {
  const request = async (args: WalletRequest) => {
    signal.throwIfAborted();
    assertMetaMaskSelection(choice);
    const result = await choice.provider.request(args);
    signal.throwIfAborted();
    return result;
  };
  const chain = () => request({ method: "eth_chainId" });
  const switchToT4 = () => request({ method: "wallet_switchEthereumChain", params: [{ chainId: T4_CHAIN_HEX }] });
  if (Number(await chain()) === T4_CHAIN_ID) return;
  try {
    await switchToT4();
  } catch (error) {
    const item = error as { code?: number; data?: { originalError?: { code?: number } } } | null;
    if (item?.code !== 4902 && !(item?.code === -32603 && item.data?.originalError?.code === 4902)) throw error;
    await request({ method: "wallet_addEthereumChain", params: [{
      chainId: T4_CHAIN_HEX, chainName: "Neo X T4 Testnet",
      nativeCurrency: { name: "Test GAS", symbol: "GAS", decimals: 18 },
      rpcUrls: ["https://neoxt4seed1.ngd.network"], blockExplorerUrls: ["https://xt4scan.ngd.network"],
    }] });
    if (Number(await chain()) !== T4_CHAIN_ID) await switchToT4();
  }
  if (Number(await chain()) !== T4_CHAIN_ID) throw new Error("WALLET_WRONG_NETWORK");
}

export function walletError(error: unknown): string {
  const item = error as { code?: number; message?: string; shortMessage?: string };
  if (item?.code === 4001 || /user (rejected|denied)|rejected by (the )?user/i.test(item?.message ?? "")) return "You cancelled the wallet request.";
  if (item?.code === -32002) return "A wallet request is already open. Check MetaMask before trying again.";
  const text = item?.shortMessage ?? item?.message ?? "";
  if (text.includes("METAMASK_PROVIDER_NOT_SELECTED")) return "MetaMask could not be selected reliably. Reload this page with MetaMask enabled. No other wallet will be used.";
  if (/WALLET_(ACCOUNT_CHANGED|CHANGED_RECONNECT)/i.test(text)) return "Your wallet connection changed. Reconnect the intended MetaMask account on Neo X T4.";
  if (/CANNOT_(READ|SAVE)_OPERATION_JOURNAL|storage/i.test(text)) return "Browser storage is unavailable. Allow site storage so pending actions can be recovered safely.";
  if (/pending|unresolved|uncertain|timeout|timed out/i.test(text)) return "Confirmation is still uncertain. Use Check pending action before trying anything else.";
  if (/sponsor|paymaster/i.test(text)) return "Sponsored gas is unavailable for this action. The game will not switch to spending your GAS.";
  if (/chain|network/i.test(text)) return "This prototype only supports Neo X T4 testnet. Check the selected network in MetaMask.";
  if (/expired|revoked|session/i.test(text)) return "The play session is unavailable. Check its status, or approve a new session when no action is pending.";
  if (/account.*chang|owner.*chang/i.test(text)) return "The wallet account changed. Reconnect the intended account before continuing.";
  return "The action could not be completed. Check pending actions before retrying. No automatic paid fallback is used.";
}

// An explicit local QA control. This is not MetaMask and never writes its key to storage.
export async function createTestWallet(): Promise<WalletChoice> {
  const { generatePrivateKey, privateKeyToAccount } = await import("viem/accounts");
  const account = privateKeyToAccount(generatePrivateKey());
  const provider: WalletProvider = {
    request: async ({ method, params }) => {
      const p = Array.isArray(params) ? params : [];
      if (method === "eth_accounts" || method === "eth_requestAccounts") return [account.address];
      if (method === "eth_chainId") return T4_CHAIN_HEX;
      if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") {
        if ((p[0] as { chainId?: string })?.chainId?.toLowerCase() !== T4_CHAIN_HEX) throw new Error("Test wallet refuses this chain");
        return null;
      }
      if (method === "personal_sign") {
        if (String(p[1]).toLowerCase() !== account.address.toLowerCase()) throw new Error("Test wallet owner mismatch");
        return account.signMessage({ message: { raw: p[0] as `0x${string}` } });
      }
      if (method === "eth_signTypedData_v4") {
        if (String(p[0]).toLowerCase() !== account.address.toLowerCase()) throw new Error("Test wallet owner mismatch");
        const data = JSON.parse(String(p[1]));
        if (Number(data.domain?.chainId) !== T4_CHAIN_ID) throw new Error("Test wallet refuses this chain");
        return account.signTypedData(data);
      }
      throw new Error(`Test wallet does not support ${method}`);
    },
  };
  return { name: "Test wallet simulator", provider, simulator: true };
}
