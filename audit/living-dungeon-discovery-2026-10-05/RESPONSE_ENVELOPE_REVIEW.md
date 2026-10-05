# Responses envelope review — 2026-10-05

## Evidence and limits

The first finite discovery candidate password check returned HTTP 200 from the game endpoint, `source: unavailable`, `failureCode: format`, `validationIssues: [provider-json]`, and one observed provider attempt. Its upstream response body was not recorded. The exact upstream cause therefore remains **unknown**: the former diagnostic cannot distinguish an oversized response from malformed JSON or invalid UTF-8. Do not claim this was a confirmed size failure.

The first check and its closed budget remain preserved in `live/LIVE.json`, `live/password-request.json`, and `live/BUDGET.json`. This review made no paid/provider calls. Any later confirmation belongs to the parent's separately bounded harness, not this source-only review.

An injected, local-only fetch reproduced the outgoing body for that synthetic password request through the real `handleJourney`; no real credential or environment file was read, and no headers were saved. The body measured 133,871 bytes: instructions 106,712 bytes, text/schema 6,955 bytes, and input 19,825 bytes. A realistic completed envelope echoing those instructions/schema measured 115,224 bytes compact or 126,829 bytes with two-space JSON formatting. The latter left only 1,171 bytes under the former 128,000-byte transport limit. These are measured synthetic envelopes, not the uncaptured live response. Additional legitimate response metadata/output can cross that old ceiling.

The local diagnosis script and body-only capture are `/tmp/discovery-envelope-review.cjs` and `/tmp/discovery-provider-outgoing-synthetic.json`. They contain synthetic scenario data only and are not a source dependency of the regression tests.

## Bounded repair

- Completed JSON and individual SSE envelope bounds: 128,000 → 512,000 bytes.
- Cumulative SSE traffic remains bounded at 512,000 bytes. Abort, cancellation, UTF-8, JSON and complete-response checks remain in place.
- Proposal structure, completion checks, models, quotas, output-token configuration and retry policy remain unchanged.
- `providerResponseCode` now preserves only the typed fixed `ResponsesProviderError.code` on both API-key and plan failures; never raw provider messages, bodies, tokens or account identifiers. Existing `failureCode` and `validationIssues` remain compatible.

## Source-only controls

Command from canonical `frontend`:

`node --import tsx --test tests/journey-responses-provider.test.ts tests/journey-provider-response-diagnostics.test.ts tests/journey-ai-funding.test.ts tests/journey-provider-failure.test.ts`

Result: **42/42 passed**, zero failures or cancelled tests, duration 2,813.702125 ms. Log: `/tmp/discovery-provider-response-tests.log`.

The added acceptance tests capture the actual generated instructions and output schema, echo them in a legitimate completed envelope with a reasoning summary and a valid unchanged compact proposal, and cross the former ceiling on the bytes actually delivered:

| Path | Completed envelope | Delivered bytes | Result |
|---|---:|---:|---|
| API key | 132,593 | 132,593 | Valid proposal accepted; one injected fetch |
| Plan SSE | 132,595 | 137,841 | Complete multi-line event accepted; one injected fetch |

Both paths also independently assert malformed/oversized fixed diagnostics, no automatic retry, no save mutation and no raw private provider content in the reply. Oversized JSON, SSE events and cumulative SSE traffic reject with `response_too_large` and cancel the reader. Existing cancellation, late response, invalid UTF-8, truncated/incomplete response, funding scope, error classification and secret-redaction controls all pass.

`npx tsc --noEmit --incremental false`: exit 0; `/tmp/discovery-provider-types.log` (empty).

`npx eslint app/living-dungeon/journey/responses-provider.server.ts app/living-dungeon/journey/ai.server.ts tests/journey-responses-provider.test.ts tests/journey-provider-response-diagnostics.test.ts`: exit 0; `/tmp/discovery-provider-lint.log` (empty).

This repair prevents a demonstrated valid wrapper-size rejection and improves safe diagnosis. It does not retrospectively prove the uncaptured provider failure or constitute a successful real AI check.

## Subsequent root confirmation

The single remaining authorised real check passed on the corrected candidate: HTTP 200, `source: ai`, ready actual-password operation, one observed provider and one sampled successful local synthetic outcome. Evidence: live-confirmation/LIVE.json and FINAL_BUDGET.json. This does not retrospectively identify the first uncaptured failure cause. The whole delivery used two requests/two observed providers, no voice calls; the batch is closed. Final code `c3137b0` additionally aligns the older living-world metadata expectation with the documented bound and preserves oversized rejection.
