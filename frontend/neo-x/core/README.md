# T4 browser player transport

The M1 app at `/neo-x` uses this module to connect an EIP-1193 owner wallet to a Nexus game account with SmartSession permissions. It supports one fixed room on Neo X T4. The permission design remains experimental.

## Interface

`createPlayerFlow({ request, provider, manifest, storage, onEvent })`

- `request(method, params, bundler)` goes through the app’s same-origin `/api/neo-x/rpc` route. The relay supports loopback development and an explicitly configured HTTPS origin backed by shared Redis storage. The client independently checks T4 identity and canonical EntryPoint receipts.
- `provider` is an EIP-1193 owner wallet. This module requests account access and `personal_sign` only; it never requests owner-wallet transactions or EIP-7702 delegation.
- `manifest` supplies `chainId: 12227332`, all nine contract addresses and runtime hashes, and `verifierAbi` including `register`, `preview`, `submitRoom`, and `getRoom`.
- `storage` is a required `getItem`/`setItem` adapter. Use `sessionStorage` in the demo. It stores public permission configuration, operation hashes and receipts, never keys or signatures. Failing a journal write stops before sending.
- `onEvent` receives `state`, `wallet-signature`, or verified `receipt` events.

Methods: `connect`, `status`, `getSnapshot`, `enableSession`, `submitRoom(actions)`, `revokeSession`, `cancelPending`, `reconcilePending`, `abandonLocalSession`, `destroy`.

The owner wallet must already be on T4. Network switching belongs to an explicit UI action. During the initial account request, the provider can announce the same first account that the user grants. A conflicting account event cancels that connection. After connecting, an account change, chain change or disconnect detaches the flow and clears the in-memory session signer.

Reads, signing callbacks and the final broadcast boundary check the same lifecycle generation. `destroy` is terminal. An invalidated flow cannot open another signing prompt or start a send. If broadcasting already began, its durable pending record is retained; a destroyed client must not overwrite a newer client's reconciliation.

## Account and permissions

An account is deterministic for the connected owner, fixed T4 domain, and verifier. New-account registration and session grant are one atomic owner operation. The fixed public room seed is a test fixture; it provides no unpredictability or VRF claim. A completed room can only be submitted once.

The two-hour session is a fresh browser-memory key. Onchain policies bind the room target, submit selector, account, chain, rules version, zero native value, expiration, and mandatory GovPaymaster. The owner signs a canonical EntryPoint operation hash using `personal_sign`; the scoped session signs the operation hash directly according to the previously tested K1 stateless validation path. The owner wallet prompt is therefore an opaque hash: the UI must display the permission scope and account clearly before approval. This UX has not been independently security reviewed.

Refreshing forgets the session key. Public metadata permits receipt reconciliation and owner revocation; a fresh session is allowed only after the locally known active one is revoked. Deleting local metadata does not revoke an onchain permission, and browser memory keys cannot be restored. Existing sessions still expire onchain. The demo does not provide a global registry or multi-tab session-management UI.

## Sending and recovery

Every send requires the exact GovPaymaster header, bounded fees, sufficient sponsor deposit, correct wallet/network, and a successful execution simulation. It persists the canonical expected operation hash before exactly one `eth_sendUserOperation` request. Transport errors and missing receipts leave an unresolved journal entry and block additional sends. `reconcilePending` performs read-only receipt checks and never resends.

The sole additional send allowed while a game operation is unresolved is explicit `cancelPending`, with a new owner signature. It sends a sponsored, zero-value account call to EntryPoint `incrementNonce` for the original operation's exact nonce lane (owner or SmartSession). The original and recovery hashes occupy separate journal slots. A canonical recovery receipt and a nonce check at that receipt's block are required before the original is archived. If a nonce race is resolved without an exact receipt, it is recorded only as `nonce-consumed`, with unknown original outcome. This never claims the original action failed or was undone: an original already validated in the same bundle can still execute. The game and permission state are refreshed before continuing or revoking a session.

Recovery remains dependent on sponsor, bundler and RPC availability, including admission/replacement rules; it is not a guaranteed immediate escape during an outage. Failed or missing recovery evidence is retained and is never blindly retried. In public mode, relay instances share an allowance of 18 ordinary broadcast attempts, up to six per game account. Once either ordinary limit is reached, eligible owner cancellations and revocations can use six additional attempts across the pilot, up to two per game account. Redis tracks these counts in the configured pilot namespace across process restarts. Loopback development keeps separate process-local counters. The relay declines sends above the allowance. The sponsor remains mandatory.

A receipt is checked against the actual chain transaction, canonical EntryPoint `UserOperationEvent`, sender, nonce, sponsor, call/initcode hashes and locally recomputed operation hash. Outer transaction success is insufficient: failed inner execution is recorded as failure. Room state is read after confirmation and compared with the contract preview. No self-funded fallback exists.

## Verification

Run `npm run test:neo-x` from the `frontend` directory to exercise the client, relay and wallet-discovery regressions against controlled fixtures. For the UI’s network-selection cases, run `node --import tsx --test tests/neo-x-wallet-network.test.ts` from the same directory.

The October one-room browser prototype completed account setup, room submission and revocation with a disposable QA wallet on public T4. The subsequent recovery changes have local regression coverage. Public T4 recovery, real MetaMask on desktop Chrome and MetaMask’s browsers on physical iPhone and Android still require integration tests. See the [M1 app instructions](../README.md).
