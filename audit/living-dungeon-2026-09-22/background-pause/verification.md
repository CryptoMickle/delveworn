# Returning to the game preserves a paused plan

Code 5a0dce7. During approved autoplay, visibilitychange to hidden and pagehide synchronously clear the turn timer and pause playback. Returning does not resume. Timer-time visibility remains a fallback; event listeners are cleaned up with the effect. Plan/journal/engine semantics are unchanged. A short notice explains explicit continuation.

Before: the visibility test failed because two WAIT steps were journaled after simulated hide-and-return in the same browser task. The old timeout-only check never observed the hidden state. before.log/trace preserve evidence. The initial anchored test filter matched no tests; rerun with the correct full-title filter produced the recorded failure.

After: six checks passed on desktop Chromium and small-iPhone WebKit: visibility return, persisted pagehide/pageshow return, and existing L-key reading pause. New tests preserve byte-identical storage during1.2 seconds after return, same plan identity, no extra commands, and exactly ten WAIT steps after Continue here. These are synthetic browser lifecycle events, not physical OS app-switch/freeze tests. No claim of exhaustive mobile lifecycle coverage.

TypeScript, changed-file ESLint and diff checks passed. Desktop/iPhone paused-plan screenshots reviewed. audit/ now excluded from Vercel uploads; local/Git evidence retained, no runtime dependencies on it found in frontend configuration.

Production: Ready dpl_BnwbUQ7zo6Fi7Z45MGwR22UneNDg, https://delveworn-lhxucxur8-crypto-mickle.vercel.app, delveworn.app alias verified. Upload99.4KB,738 deployment files after excluding local evidence. Original journey remains Milo free, dark turn13, health40/40, energy14 on read-only inspection. No production game actions taken.
