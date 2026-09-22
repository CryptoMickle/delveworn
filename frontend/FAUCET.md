# Delveworn's in-app Somnia faucet

The Onchain Dungeon entrance can send 0.2 native STT directly to the connected
wallet. Players stay on the page, and success is shown only after a successful
transaction receipt. This feature is limited to Somnia Shannon (chain 50312).

## Reference implementation

[Echonome's DoraHacks submission](https://dorahacks.io/buidl/48535) links to its
public repository. Its [Next.js faucet route](https://github.com/jadonamite/echonome/blob/a27dded8e68a70f435dd0e2073b866418f3f7cc8/apps/web/app/api/faucet/route.ts)
uses a server wallet to send native STT from an in-app request. Delveworn uses
this architecture with its own dedicated wallet and durable quotas.
[Relay's gas-drip route](https://github.com/SohamJuneja/relay/blob/1bf8935677e01ce456d9f23968bbcc04a1c2a3c6/packages/api/src/routes/faucet.ts)
also demonstrates direct STT funding, small payouts and Shannon's higher gas
allowance for new addresses. No credentials from either project are used.

## Activation

The faucet is off by default. No faucet wallet or production secrets are
included in the repository.

1. Create a dedicated faucet wallet and fund it with Shannon testnet STT.
   Keep at least 0.3 STT available; payouts are 0.2 STT plus transaction fees.
   Do not reuse a deployer, operator, player or Market Dungeon wallet.
2. Set `DELVEWORN_FAUCET_PRIVATE_KEY` as a server-only secret and
   `DELVEWORN_FAUCET_ENABLED=true` in the Delveworn deployment.
3. Set `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or the equivalent
   `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Production refuses
   to activate without durable storage. Its `dw:faucet:<wallet>:` namespace
   is separate from leaderboard records.
4. Set `NEXT_PUBLIC_DEPLOYMENT=somniaShannon` and the correct
   `NEXT_PUBLIC_SITE_URL` for the deployment's origin.
5. Restart/redeploy, then check the entrance and verify one real payout to an
   unfunded test wallet. Deployment and a real payout have not been performed
   as part of the local implementation.

Local development uses a private JSON file in the OS temporary directory;
`DELVEWORN_FAUCET_LOCAL_FILE` can choose a persistent absolute path. Put local
secrets in ignored `frontend/.env.local`, never a `NEXT_PUBLIC_` variable.
`DELVEWORN_FAUCET_RPC_URL` optionally overrides the Shannon RPC endpoint; the
network ID is checked before sending.

## Limits and recovery

- One request per wallet per 24 hours, only if its balance is below 0.05 STT.
- Three requests per IP per hour and 50 requests globally per 24-hour window.
  Vercel's provider-controlled IP header is hashed; other hosting uses a
  shared conservative quota until its trusted proxy configuration is added.
- One sender operation at a time across server instances. Signed transaction
  data is stored before sending. Ambiguous submissions can only rebroadcast
  the same transaction; another payout waits for its receipt.
- An unresolved transaction blocks further payouts, with a seven-day recovery
  record. Inspect its hash and sender nonce before any manual recovery. Do not
  delete quota or pending records simply to retry a request.
- A reverted transaction is reported as failed and retains its wallet cooldown.
  The button can recheck an empty or temporarily unavailable faucet after refill.
- Disabling `DELVEWORN_FAUCET_ENABLED` stops new requests. Keep the wallet
  balance limited to the intended test-token distribution budget.

Run the focused checks with `node --import tsx --test tests/faucet.test.ts`
from `frontend/`. They cover network isolation, funding thresholds, duplicate
requests, uncertain broadcasts, concurrency, quotas, storage failures and
disabled/cross-origin HTTP requests. No live funds are used by these tests.

This feature does not modify Market Dungeon or The Living Dungeon.
