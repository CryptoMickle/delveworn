# Faucet production activation

The user explicitly approved storing the dedicated faucet key as a hidden Vercel production secret, enabling the faucet, and publishing the reconnect fix and faucet to delveworn.app.

- Vercel project: `crypto-mickle/delveworn-app`, `prj_A47ZXzXxlaZxAucvGourGGnYr1a5`.
- `DELVEWORN_FAUCET_PRIVATE_KEY` was successfully added for Production as a hidden Secret. Its value was passed through stdin and never printed.
- `DELVEWORN_FAUCET_ENABLED` was successfully added for Production with value `true`.
- Dedicated wallet verified: `0x7c91302d5506f85E4ecEEeA1AB5f1d043Ae802C2`.
- Faucet and reconnect regression tests: 14 passed.
- Release candidate source: `2bf506df3a97aaf7aa9661e64a9133d963a2a7ec`, in `/private/tmp/delveworn-tester-feedback` (detached HEAD).
- This candidate differs from the then-live `24403b3` frontend only in the four reconnect-fix files. It does not introduce Living Dungeon changes.
- Candidate deployment: `dpl_6u8ANj6oZQEhWzWvpqfJx8gtriFo`, https://delveworn-327rf4ylj-crypto-mickle.vercel.app.
- Vercel blocked deployment before building: `TEAM_ACCESS_REQUIRED`, `isVerified: false`. Exact reason: "The deployment was blocked because the commit author doesn’t have permission to create deployments for this project."
- The CLI is authenticated as `cryptomickle`, owner of team `crypto-mickle`. Commit author is `CryptoMickle <318943357+CryptoMickle@users.noreply.github.com>`. The GitHub identity/commit attribution must be verified through Vercel's supported account/team configuration before retrying. Do not remove or falsify Git metadata to bypass this check.
- No domain promotion and no production faucet payout were performed by this task. The environment activation takes effect only in a successfully built new deployment.

Before retrying, recheck the current production deployment and concurrent Living Dungeon work. Another task is preparing newer Living Dungeon changes; avoid rolling them back by blindly promoting this older candidate.

## Follow-up: live faucet and session repair

The user reported that the faucet and popup-free play did not work, clarified that failure occurs after `ENABLE POPUP-FREE PLAY`, and reauthenticated GitHub CryptoMickle in Vercel.

- The live deployment `dpl_Haiq9yiYaiK4huHMR9wX4NKBH8TC` was created at `1790153844166`; the faucet key and enabled flag were added at `1790153856827` and `1790153859623`. That deployment predated both variables and returned HTTP 503 from `/api/faucet`.
- Another deploy from the worktree was blocked (`dpl_96ST1HjoVW2DxTgYigWdk2sNvJPe`). Its metadata contained only generic `gitCommit*` fields; the successful main-repository deployment supplied the actual GitHub repository attribution. No author identities, permissions or metadata were falsified or removed.
- Before using the main checkout, compared its entire frontend and `.vercelignore` against live source `e2009d1`, and checked for tracked/untracked frontend changes. They were identical. A rebuilt candidate `dpl_Ah6p7XPE5bG8aGwLZnrynS4bFXQR` then built successfully and `/api/faucet` returned `ready`. It was promoted to delveworn.app.
- A production claim of 0.2 STT was made to a dedicated test wallet `0x31882cdD9bCA4FFce921910cA224CBF607C15CA2`. Its private key is in a separate mode-0600 file under `/private/tmp`, never printed or committed.
- Confirmed payout: `0x28742d45cb84ae3eb7374b1ce413688fb33263b1f9bdf866d1b5e024db818685`. Independent RPC verification found receipt `success`, sender the dedicated faucet, value 0.2 STT, and recipient balance 0.2 STT. The public API also returned `confirmed`.
- Browser inspection of the public entrance showed `CONNECT WALLET FOR TEST STT`, replacing the unavailable message.

### Popup-free play

Source commit `e04047c` changes only the onchain page, Somnia session module, a small player-facing error classifier and their tests. The Living Dungeon frontend remains identical to `a200cce`.

- Session creation/revocation now receives the connected wagmi provider and uses Thirdweb's EIP-1193 adapter with `autoConnect`. Previously it started a second independent `createWallet("io.metamask").connect()` call, which could lose the existing SDK/mobile connection or choose another injected provider. The new path does not request accounts again; owner identity is checked before session approval.
- Check/switch to the active chain before permission approval and reject a switch that did not complete. Existing restricted target, zero-value, expiry, owner and signer checks remain in force.
- Distinguish declined, pending, disconnected, wrong-chain and sponsorship failures without displaying provider payloads or signing data.
- 27 targeted regression tests passed; TypeScript passed; ESLint reported no errors (12 existing warnings in the large onchain page).
- Read-only calls to the live Thirdweb endpoint with the public client and production Origin succeeded.
- Real-SDK simulation using a synthetic provider reached permission signing, sponsorship and user-operation signing using only the existing provider. It did not request accounts again. An explicit outbound allowlist blocked `eth_sendUserOperation`; no session or gameplay transaction was submitted by that simulation.
- The user's actual MetaMask approval remains unverified. Automatic review rejected a production button click because it could initiate wallet authentication/signing. Tests used the isolated provider and read/simulation-only network guard instead.

### Final publication

Session source `e04047c` built successfully on Vercel as `dpl_ArCnXozLNmE45SVDXbc52XivZ7Hv`, https://delveworn-1utwpkmle-crypto-mickle.vercel.app. Before promotion, `/onchain` returned HTTP 200 and the faucet retained the earlier confirmed transfer and cooldown. This deployment was promoted to https://delveworn.app. The public faucet returns `ready`; a repeated claim for the same test recipient returns the original confirmed transfer, without another payout.

The final publication used the canonical main checkout after verifying an allowlist of exactly five changed Somnia session files relative to the previous source. No Living Dungeon files changed in this release. The Market Dungeon project was not accessed or changed.

## Follow-up: initial MetaMask connection

The 11:55 screenshot shows `MetaMask connection failed.` This message comes from the initial wallet connection catch, before the session approval code addressed above. The screenshot does not contain the underlying provider error, so the exact Chrome failure is not established.

- The user explicitly authorized testing only the connection button, stopping before signing, session approval or transactions.
- The production button opened MetaMask's mobile/extension-install dialog in the controllable browser. That browser has no MetaMask extension; Chrome control is unavailable. Returned to the entrance without authentication, signing, approval or transactions. This does not reproduce the user's Chrome failure.
- The existing selector always picked `metaMaskSDK`. Its installed `connect()` implementation initializes MetaMask Connect even when an EIP-6963 extension provider is available. Added a direct injected connector that uses Wagmi's MetaMask-filtered EIP-6963 provider, with legacy MetaMask detection as a fallback. Selection prefers that connector when an extension exists and preserves an already-connected MetaMask transport when changing play modes. Mobile/QR SDK connection remains available when no extension exists.
- Provider identity uses known connector IDs, not a wallet's display name. Legacy detection excludes other compatible extensions. Declined/pending requests do not trigger a second connection path.
- Connection errors now explain declined, pending, missing-provider and network failures; unknown provider errors can show a numeric connection code without exposing request payloads.
- 33 targeted tests passed, including real Wagmi/injected-connector integration against an isolated provider, multiple-wallet selection, network switching, pending/declined requests, session permission constraints and faucet regressions. Test provider rejects every signing, transaction and session request. TypeScript passed; scoped ESLint has no errors and the same 12 existing onchain-page warnings.
- Before publication, live deployment is still `dpl_ArCnXozLNmE45SVDXbc52XivZ7Hv`. The canonical frontend is identical to its source `e04047c`.

The user's installed MetaMask and full popup-free setup still require verification. Do not describe the isolated-provider tests as proof that their Chrome issue is resolved.

Connection source `c505b21` built successfully as `dpl_CKqvYbS3hUDLrww8WwR8ccCoqZU9`, https://delveworn-95d9qd9ro-crypto-mickle.vercel.app, and was promoted to delveworn.app. Preflight verified exactly six changed wallet code/test files relative to the previous live source and a clean frontend; Living Dungeon files are identical. Candidate `/onchain` returned 200 and `/api/faucet` returned `ready`. After promotion the public domain served the new connection-feedback code and the faucet still returned `ready`. Browser inspection confirmed the entrance and mobile/QR fallback dialog still open. Stopped before any authentication/signing/session approval/transaction and returned to the entrance.

## Follow-up: faucet connection opened gameplay

The user confirmed wallet connection now succeeds, but the faucet connection button opened the game without a payout. The entrance passed the normal `connectWallet("metamask")` callback to the faucet. Wagmi's connection effect then loaded the player and unmounted the faucet before the second, explicit claim action.

- Added a separate faucet connection intent. Its wallet notification keeps the entrance open, does not load a player or restore a remembered session, and exposes the connected owner address to the faucet. The player chooses a play mode explicitly after using the faucet.
- Faucet copy explains the two steps: connect, then `GET 0.2 TEST STT`. Labels distinguish `STT RECEIVED` from `WALLET ALREADY HAS STT`; actual transfers expose an explorer link.
- A read-only production status request for the address the user previously supplied returned `funded`. Existing faucet policy declines an additional payout when the wallet already has at least 0.05 STT. No balance limits, claims, keys or backend policy were changed.
- 41 targeted tests passed, including execution of the production connection handler and wallet effect with connection notifications arriving before connect resolves; remembered sessions, account changes, cancellation, explicit play selection, the actual panel's claim request, and funded/confirmed presentation. TypeScript passed; scoped lint has no errors and 12 existing warnings. These tests use isolated wallet/API boundaries and do not constitute testing the user's actual MetaMask.
- Before publication, production remained `dpl_CKqvYbS3hUDLrww8WwR8ccCoqZU9` with source `c505b21`.

Faucet-entry source `3b3b974` built and was promoted as `dpl_GDnoTQ27NwuativUYrM91wUUkviG`, https://delveworn-psg5adxzi-crypto-mickle.vercel.app. Preflight allowed only the two onchain/faucet components and the regression test; Living Dungeon remains identical. Candidate and public `/onchain` returned 200; `/api/faucet` returned `ready`. Public JavaScript and browser DOM contain the updated two-step instructions. The authorized browser connection-only click kept the faucet and entrance visible with controls disabled during connection, instead of switching to the gameplay loading screen. The browser lacks MetaMask, so completed connection remains covered by isolated-provider tests, not the user's installed wallet. No payout, signature or session approval was performed during this follow-up.

## Follow-up: confirmed duplicate connection error

The next screenshot still showed a generic MetaMask error. The user supplied a Chrome console stack pointing to `2cdmfuneum349.js:1:59749`, from `@wagmi/core@3.6.5`. Fetching that exact public production bundle and checking the reported column identified `throw new ConnectorAlreadyConnectedError`, before any call to the wallet provider. This establishes the error type from the user's actual session; it is not an inferred locked-wallet or faucet failure.

- The click handler had relied on the React render's `isConnected`/address values. It now reads the current Wagmi connection and handles a connection completed by background reconnect, including one that completes immediately before the mutation.
- An existing connection is reused only after read-only `eth_accounts` and `eth_chainId` checks. The same connector must still be current when those checks complete. No cached address is accepted after authorization is lost; disconnects/account-context changes cannot resurrect the old connection. Genuine rejected requests still propagate.
- The verified connection updates Wagmi's status, owner and chain so the faucet sees the authenticated owner even if background reconnect has not finished its other probes. It does not request another permission, signature or session approval.
- Reproduction tests first demonstrate the exact `ConnectorAlreadyConnectedError` with the installed Wagmi action, then verify recovery without a second wallet permission request. They cover the pre-mutation race, stale disconnected UI, revoked authorization and disconnect during verification. The entrance-flow tests now execute the real connection helper and Wagmi connect action together.
- 48 targeted tests passed. TypeScript and scoped lint passed with only the existing onchain-page warnings. No Living Dungeon or Market Dungeon files changed.
- Before publication, production remained `dpl_GDnoTQ27NwuativUYrM91wUUkviG`, source `3b3b974`.

Connection-reuse source `56b6317` built successfully as `dpl_5sWHutZuq5xoJ3Wjy8mDQXP92cm8`, https://delveworn-22tm8vn3q-crypto-mickle.vercel.app, and was promoted to delveworn.app. Candidate `/onchain` returned 200 and `/api/faucet` returned `ready`; the public endpoints retained those results after promotion. Public bundle `/_next/static/immutable/chunks/253yznfpt01mf.js` was inspected and contains the verified-account reuse, state synchronization and `ConnectorAlreadyConnectedError` recovery paths. Production optimization renamed the helper, so publication was verified from the actual function bodies rather than the source function name. The user's actual MetaMask retry remains to be confirmed; no wallet signature, session approval or token transfer was performed by this follow-up.
