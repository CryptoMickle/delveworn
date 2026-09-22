import { createHmac } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createPublicClient, createWalletClient, defineChain, http, keccak256, parseEther, TransactionReceiptNotFoundError, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { isSomniaDeployment } from "../deployment";
import { FAUCET_AMOUNT, FAUCET_CHAIN_ID } from "./policy";
import { FaucetService } from "./service.server";
import { LocalFaucetStore, RedisFaucetStore } from "./store.server";

type Environment = Record<string, string | undefined>;
export function createFaucetBackend(env: Environment) {
  if (env.DELVEWORN_FAUCET_ENABLED !== "true" || !isSomniaDeployment(env.NEXT_PUBLIC_DEPLOYMENT)) return null;
  // Never fall back to a deployer, operator, user or another project's key.
  const key = env.DELVEWORN_FAUCET_PRIVATE_KEY?.trim();
  if (!key || !/^0x[\da-fA-F]{64}$/.test(key)) return null;
  const redisUrl = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const redisToken = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (env.NODE_ENV === "production" && (!redisUrl || !redisToken)) return null;
  try {
    const account = privateKeyToAccount(key as Hex);
    const rpc = env.DELVEWORN_FAUCET_RPC_URL || "https://api.infra.testnet.somnia.network";
    const chain = defineChain({
      id: FAUCET_CHAIN_ID, name: "Somnia Shannon Testnet", testnet: true,
      nativeCurrency: { name: "Somnia Test Token", symbol: "STT", decimals: 18 },
      rpcUrls: { default: { http: [rpc] } },
    });
    const transport = http(rpc, { timeout: 8_000, retryCount: 0 });
    const publicClient = createPublicClient({ chain, transport, cacheTime: 0 });
    const wallet = createWalletClient({ account, chain, transport });
    const store = redisUrl && redisToken
      ? new RedisFaucetStore(redisUrl, redisToken, account.address.toLowerCase())
      : new LocalFaucetStore(env.DELVEWORN_FAUCET_LOCAL_FILE || join(tmpdir(), `delveworn-faucet-${account.address.toLowerCase()}.json`));
    const service = new FaucetService(store, {
      chainId: () => publicClient.getChainId(),
      balance: address => publicClient.getBalance({ address }),
      async prepare(to) {
        if (await publicClient.getChainId() !== FAUCET_CHAIN_ID) throw new Error("Wrong faucet network");
        const request = await wallet.prepareTransactionRequest({
          account, to, value: parseEther(FAUCET_AMOUNT),
          // Shannon charges more for a previously unfunded address. Never use
          // the ordinary EVM 21,000 gas limit for this onboarding transfer.
          gas: BigInt(600_000), maxFeePerGas: BigInt(60_000_000_000), maxPriorityFeePerGas: BigInt(0),
        });
        const raw = await wallet.signTransaction(request);
        return { raw, hash: keccak256(raw) };
      },
      async broadcast(serializedTransaction) { await publicClient.sendRawTransaction({ serializedTransaction }); },
      async receipt(hash) {
        try { return (await publicClient.getTransactionReceipt({ hash })).status; }
        catch (error) { if (error instanceof TransactionReceiptNotFoundError) return "pending"; throw error; }
      },
    }, account.address);
    return { service, ipHash: (ip: string) => createHmac("sha256", key).update(`delveworn-faucet:${ip}`).digest("hex") };
  } catch { return null; }
}

let backend: ReturnType<typeof createFaucetBackend> | undefined;
export function getFaucetBackend() { return backend ??= createFaucetBackend(process.env); }
