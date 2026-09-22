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

Awaiting protected deployment and real AI checks.
