# Neo X milestone 1 pilot

One-room T4 demo at `/neo-x`, integrated from the existing local player-flow prototype. This is a controlled testnet pilot. It does not implement the ten-room milestone or a mainnet beta. The fixed public seed is reproducible, not VRF. The prototype contracts and session design have not received an independent security audit.

## Deployment

Run the Vercel CLI from the repository root (the project build root is `frontend`). Use a Preview deployment of the existing `delveworn-app` project with the dedicated custom origin `https://neo-x.delveworn.app`; the playable URL is `/neo-x`. Set these values on that deployment:

```text
NEO_X_PLAYER_T4=1
NEO_X_PUBLIC_ORIGIN=https://neo-x.delveworn.app
NEO_X_REDIS_NAMESPACE=m1
LIVING_DUNGEON_AI_ENABLED=false
DELVEWORN_FAUCET_ENABLED=false
DELVEWORN_LEADERBOARD_ENABLED=false
```

Redis REST credentials must be available as `NEO_X_REDIS_REST_URL` / `NEO_X_REDIS_REST_TOKEN`, `KV_REST_API_URL` / `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (in that priority). The URL must use HTTPS. Credentials remain server-side. Missing or unavailable Redis closes public access. The existing Preview KV can be reused; the `neo-x:t4:m1` prefix is separate from the existing leaderboard. The flags above disable unrelated AI, faucet, leaderboard and onchain-profile writes on this preview.

The main Delveworn production alias is not a deployment target for this pilot. The dedicated domain must also have an explicit Deployment Protection Exception to be publicly accessible: assigning a custom preview domain alone does not remove Vercel Authentication. The exception is limited to this demo hostname; other previews retain their protection. The API accepts only the configured exact HTTPS origin and validates forwarded host/protocol. Runtime environment values are sufficient; no public credential or private key belongs in the build.

## Bounded pilot capacity

Redis atomically allows 18 ordinary broadcast attempts overall and 6 per account, followed by at most 6 recovery-only attempts overall and 2 per account. Failed or uncertain broadcasts also consume their slot. Counts have no TTL: they survive process restarts and redeployments using the same store and namespace. Do not reset the namespace to evade a full pilot budget. Resetting or deleting Redis data also removes its counters.

Upstream calls share a global 800 ms pacing interval and at most 8 active leases. Reads do not consume broadcast slots and have no lifetime quota. This limits testnet sends, not all hosting or Redis usage. Recovery still depends on the public sponsor and bundler accepting it. There is no player-funded fallback or sponsor-capacity guarantee.

The API validates the canonical deterministic account, two-hour session, fixed sponsor, permitted targets, calldata and zero native value before sending. Browser lifecycle checks stop late wallet callbacks after a genuine account/network change or navigation. Session keys exist only in browser memory. Reloading requires reconciliation and, where applicable, owner-signed revocation before a new session; it does not restore a lost key.

## Verification

From `frontend`:

```sh
npm ci --ignore-scripts
npm run test:neo-x
node --import tsx --test tests/neo-x-wallet-network.test.ts
npx eslint app/neo-x app/api/neo-x neo-x/server tests/neo-x-wallet-network.test.ts
npm run build -- --webpack
```

Real Redis concurrency/expiry tests use a local Unix socket and require Redis binaries:

```sh
REDIS_SERVER_BIN=/path/to/redis-server REDIS_CLI_BIN=/path/to/redis-cli node --test neo-x/tests/public-redis.integration.mjs
```

Post-deployment checks: GET `/neo-x`, GET `/api/neo-x/config`, then an exact-origin POST to `/api/neo-x/rpc` with `{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[],"bundler":false}`. Check the returned chain against manifest chain 12227332. A cross-origin request and disallowed method must fail. These checks require no signatures or broadcasts.

Local Chromium and mobile-emulated Chromium/WebKit smoke checks verify entry states, wallet selection/rejection and navigation. Fixtures used for those UI checks are not evidence of an onchain settlement. Milestone acceptance still requires actual MetaMask desktop plus MetaMask on physical iPhone and Android, with observed session approval, room settlement, receipts and recovery behavior. Do not describe emulation as those device checks.

## Provenance

The original prototype is `neo-x-bundler-lab/player-flow-2026-10-21` in the local Delveworn project. The copied source is now self-contained under this folder and `app/neo-x`; the T4 manifest records deployed contract addresses, runtime hashes and deployment transaction. No contract deployment or wallet transaction is part of publishing the frontend. See `core/README.md` for permission and recovery semantics, and `contracts/README.md` for the one-room fixture.
