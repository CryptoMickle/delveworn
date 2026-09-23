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
