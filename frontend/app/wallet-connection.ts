import { ConnectorAlreadyConnectedError, type Config, type Connector } from "wagmi";
import { getAddress } from "viem";

async function reuseWalletConnection(config: Config, connector: Connector) {
  const existing = config.state.connections.get(connector.uid);
  if (config.state.current !== connector.uid || existing?.connector !== connector) return null;

  // A reconnect can populate `current` before setting status to `connected`.
  // Confirm authorization with read-only wallet calls, never cached addresses.
  const [accounts, chainId] = await Promise.all([connector.getAccounts(), connector.getChainId()]);
  if (config.state.current !== connector.uid || config.state.connections.get(connector.uid) !== existing) {
    throw new Error("The wallet connection changed. Select your wallet again.");
  }
  if (!accounts[0]) throw new Error("No authorized wallet account. Unlock MetaMask and connect again.");

  config.setState(state => ({
    ...state,
    status: "connected",
    connections: new Map(state.connections).set(connector.uid, { ...existing, accounts: [accounts[0], ...accounts.slice(1)], chainId }),
  }));
  return getAddress(accounts[0]);
}

/** Treat an authenticated connection completed by background reconnect as success. */
export async function connectOrReuseWallet({ config, connector, chainId, connect }: {
  config: Config;
  connector: Connector;
  chainId: number;
  connect: (parameters: { connector: Connector; chainId: number }) => Promise<unknown>;
}) {
  const existing = await reuseWalletConnection(config, connector);
  if (existing) return { reused: true as const, address: existing };
  try {
    await connect({ connector, chainId });
    return { reused: false as const };
  } catch (error) {
    // Connection can also finish between the check above and the mutation.
    if (error instanceof ConnectorAlreadyConnectedError) {
      const existing = await reuseWalletConnection(config, connector);
      if (existing) return { reused: true as const, address: existing };
    }
    throw error;
  }
}
