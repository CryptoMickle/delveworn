# Onchain share preview

The user reported that Discord showed an onchain link with a "Local Practice Mode / No VRF" image. `/onchain` inherited the root `app/opengraph-image.tsx` image despite its onchain title and description.

- Source: `ff0b54e` (four frontend files only).
- Added route-specific title/description/canonical/OG/Twitter metadata, describing Somnia Shannon Testnet, gameplay actions, VRF and the in-game STT faucet.
- Added a 1200 × 630 static PNG and accessible alt text under `/onchain`. It composes existing Delveworn art and logo, with chain-neutral onchain/VRF copy so other EVM deployments remain accurate. Next generates versioned image URLs and shares the image with Twitter metadata.
- The image can be regenerated from frontend using `node --import tsx scripts/render-onchain-social-image.tsx`. No new package dependencies or remote image-generation calls.
- Visually reviewed the final PNG. TypeScript, scoped ESLint and diff checks passed. A local Discordbot request verified metadata and PNG dimensions; Next dev intentionally uses its local origin for file-based images. Production metadata uses `https://delveworn.app`.
- Production build passed. Candidate HTML and image returned 200; the image exactly matched the reviewed source bytes, and faucet GET returned `ready`.
- Deployment: `dpl_DvvQNgCF64idQbKJHYGrka2Lhu8w`, https://delveworn-1h69td046-crypto-mickle.vercel.app, promoted to https://delveworn.app.
- Public Discordbot HTML, OG/Twitter image URLs, exact image bytes and the optional `/onchain?share=2` sharing URL were verified after promotion. Faucet remained `ready`; no wallet actions or claims were performed.
- Existing Discord messages may retain cached cards; external cache invalidation was not performed or verified.

The canonical repository had concurrent uncommitted Living Dungeon work. Deployment therefore used a clean local clone at the reviewed commit, retaining the genuine GitHub origin and commit identity. A preflight allowed exactly the four share-preview files relative to production `56b6317`; Living Dungeon matched production. The canonical checkout fast-forwarded to the source commit without modifying the concurrent files. The previous public deployment was rechecked immediately before promotion to avoid replacing a newer release. Market Dungeon was not accessed.
