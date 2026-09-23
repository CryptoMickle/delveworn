import { http } from "viem";
import { createConfig } from "wagmi";
import { activeDeployment } from "./chain-config";
import {
  createActiveMetaMaskConnector,
  createActiveMetaMaskExtensionConnector,
  createActiveRiseWalletConnector,
} from "./wallet-connectors";

export function createActiveWagmiConfig() {
  const connectors = [];

  const riseWalletConnector =
    createActiveRiseWalletConnector();
  const metaMaskConnector =
    createActiveMetaMaskConnector();
  const metaMaskExtensionConnector = createActiveMetaMaskExtensionConnector();

  if (riseWalletConnector) {
    connectors.push(
      riseWalletConnector
    );
  }

  if (metaMaskExtensionConnector) connectors.push(metaMaskExtensionConnector);

  if (metaMaskConnector) {
    connectors.push(
      metaMaskConnector
    );
  }

  return createConfig({
    ssr: true,
    chains: [
      activeDeployment.chain,
    ],
    connectors,
    transports: {
      [activeDeployment.chain.id]:
        http(
          activeDeployment.rpcUrl
        ),
    },
  });
}

export const wagmiConfig =
  createActiveWagmiConfig();
