# Public verification after rollout

Target: https://delveworn.app, after the rollout owner confirmed promotion of source commit `8a92a1d`, deployment `dpl_Cp9JKbJWXR2CjMrCMSbfAVrD3FUM`.

**32/32 passed in 2.0 minutes: 16 desktop Chromium and 16 iPhone SE WebKit cases.** One run, no retries, no failures and no source changes during verification. The runner was configured to stop on the first failure.

| Scope | Passed |
| --- | ---: |
| Opening introduction, both NPC timelines and physical actors, prevention, queue, revisits and personal goal | 16 |
| Existing blocked-step correction, replay and reload | 2 |
| Home/practice/older-mode entry routes | 6 |
| Exact raw-save export for malformed, empty and valid wrong-version data | 6 |
| Spoken dialogue ordering with synthetic audio | 2 |

All AI responses in this run were intercepted synthetic proposals. Speech was mocked; `LIVING_REAL_SPEECH=false`, and the real-speech test was excluded from the explicit selection. This browser run made **zero paid provider calls**. It used disposable contexts seeded with synthetic saves; no user's browser storage was accessed. The rollout owner's separate live-AI probe is not part of these counts.

The tests verify warning-after-attempt chronology, one movement by the correct NPC, no premature queued request, no duplicated replay/reload effects, six protected old save slots, visible unclamped pending warnings on the phone, no-turn goal save/change/clear, and exact recovery exports separated from the temporary visit. The public phone opening and post-warning screenshots were also inspected visually; the fixed warning is visible beside the next-action controls.

Evidence:

- `public-browser.log`: complete test output.
- `public-browser/`: public screenshots and runner status.
- `public-evidence.json`: result metadata and SHA-256 hashes.
- `BROWSER_VERIFICATION.md`: local investigation, fixes and detailed scope.

No human enjoyment, real-device, audible-voice or assistive-technology claim follows from this run. The separate human playtest remains outstanding.

Reproduction from `frontend` after authorization for the target URL:

```sh
LIVING_PUBLIC_BASE=https://delveworn.app LIVING_REAL_SPEECH=false npx playwright test --config=tests/manual/public-playwright.config.ts tests/e2e/journey-opening-agenda.spec.ts tests/e2e/journey-room-interruption.spec.ts tests/e2e/journey-entry.spec.ts tests/e2e/journey-voice-playout.spec.ts tests/e2e/journey-save-recovery.spec.ts --grep 'opt-in opening|warns after the whole|successful response prevents|fresh warning pauses|revisiting the opening|personal goal|a blocked later step|the home page explains|practice guidance follows|older modes keep|spoken dialogue keeps|can be exported exactly' --max-failures=1 --output=/tmp/delveworn-opening-public-verification
```
