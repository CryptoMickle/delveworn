# Gary conversation correction — 22 September 2026

## Reported problem

The model returned `State his terms for Milo’s release.` as Gary’s spoken words. It satisfied the shape of a say effect, so the old boundary accepted it. The generic success headline then reported `It worked.` although only dialogue had been executed.

## Change

The active journey interpreter explicitly requires spoken in-character replies, supplies a concrete bad/good example and describes the speech field in its output schema. A narrow guard catches obvious writing directions before preview. One bounded rewrite is allowed within the existing request deadline; it may change only NPC speech, never player words, effects, risk or agreements. Failed rewrites stay unplayable and uncached. This is not a general semantic verifier of every possible AI answer.

Dialogue-only attempts now show `A conversation` for guaranteed speech, a conversation preview, and `You talked.` after execution. Questions do not silently accept deals or rescue Milo.

The released engine, save version and replay rules are unchanged; existing bad dialogue still replays, and the prompt asks the model to answer a later clarification rather than treating the old direction as a concrete offer.

## Checks

18 focused unit checks and 14 browser checks passed, including PC and iPhone conversation results, full expedition, separate tutorial save, reports, cancellation and old saves. Type checking and focused lint passed. Desktop result visually inspected.

Prompt/schema guidance: [OpenAI Docs — Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), which recommends field descriptions, examples and evaluations; schema conformance does not eliminate content errors.

## Publication

Published on https://delveworn.app/living-dungeon.

- Source commit: `7503f1a`.
- Deployment: `dpl_RtF2z9m4yVUxaj8S2L3KiggPaoBJ`, https://delveworn-iamlfjm7w-crypto-mickle.vercel.app.
- Production compilation and type check passed; deployment READY and promotion succeeded.
- Three real AI checks on the protected deployment passed: English question, Norwegian question and a clarification following a synthetic historical bad line. Every reply gave concrete spoken terms, with no accepted agreement, key transfer or release.
- One further real AI check passed on the public domain. Gary asked for cheese, return of the key and not being bound. These were proposed conditions, not an accepted deal.
- The real checks used fresh in-memory worlds only. No user's browser storage or expedition was read or changed. AI variability remains; the boundary detects the reported direction pattern and similar explicit stage directions, not all possible semantic defects.
