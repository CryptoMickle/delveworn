# AI generation versus repair diagnosis

Code 14119f1 adds bounded, text-free diagnostics to the existing response: elapsed milliseconds, attempt number (maximum two), generation/validation stage, and a fixed outcome category. No player/model text, credentials, identifiers, entity names or raw provider errors are included. Diagnostics are not cached as if new and are not stored in expedition journals or displayed as product content.

The shared 12-second deadline, rate authorization per provider call, goals/constraints, model and approval flow remain unchanged. A late provider response cannot proceed after timeout. No engine or save changes.

Validation: 29 AI/companion tests pass. New tests distinguish first-generation timeout from repair timeout, verify two attempts on successful repair, stale timing omission on cache hits, and sanitized incomplete/malformed/oversize/provider-error categories. TypeScript, ESLint and diff checks pass. No visual change.

Production diagnosis pending: run the unchanged garden-public-report case once, in an isolated in-memory expedition. Do not select a lucky retry or weaken goal verification.

## Production result

Ready dpl_Hhv2To78Tpaz12SjwxK2eJV33GQd, https://delveworn-8b4kvpr5h-crypto-mickle.vercel.app; delveworn.app alias verified. One unchanged request: 13,063 ms end-to-end; diagnostics elapsed 12,042 ms. Attempt 1 took 7,211 ms and was rejected at validation as goal-unmet. Attempt 2 timed out during generation after 4,766 ms. This sample establishes that the correction ran out of the shared deadline, not that the first model request itself timed out. The coarse category does not identify which goal was missing. The case remains unsolved. No repeated unchanged request was made. Production user save remains at chamber 1, turn 13, 40 health and 14 energy, Milo free.
