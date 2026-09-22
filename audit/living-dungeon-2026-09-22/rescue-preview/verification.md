# Checked rescue witnesses in the plan preview

Code 1721c32. The expedition plan review now shows who actually witnesses RELEASE in the simulated plan, distinguishes an earlier observation from a new one, identifies a witness who cannot report afterwards, and states whether the actual rescue report arrives. Captives remembering their own rescue are not report-capable guards/scribes. Report evidence follows the delivered report → same witness's observation → public RELEASE chain.

The shared pure evidence functions were extracted from ai-plan-check.ts, which re-exports them for existing callers. The preview uses its existing simulated final state; no second simulation, AI call or player action is required. The optional preview field is not stored in saves. Engine rules, published room geometry and journal format are unchanged.

## Checks

- Entire unit suite: **465 passed** (`tests-final.log`), including historical replay checks and new rescue-preview cases.
- An initial new assertion expected the short name Velvet Rot; the canonical display name includes “· Zombie”. The assertion was corrected; actual witness selection was already correct. Initial failure is preserved in `tests.log`.
- New cases compare forecast evidence with actual execution, distinguish new/old witnesses, verify real delivery, hidden rescues, defeated reporters and closed routes, and ensure the original state remains unchanged.
- TypeScript, ESLint and whitespace checks passed.
- Six PC/small-iPhone browser cases passed (`browser-final.log`): two staged rescue previews plus existing compact wait/edit/execute flow on both devices. AI replies deliberately name the wrong scribe; the checked panel independently names Velvet Rot. Merely requesting/reviewing a plan does not advance the room.
- Both initial mobile screenshots and the compacted final rescue screenshot were visually inspected. Redundant generic outcome/report text is removed from the main view; all-action witnesses and other report claims remain in expandable details. Costs and approval stay visible. No horizontal overflow.
- The shared resource component hides its generic report sentence only when its caller explicitly shows the new evidence panel. The tutorial's existing report explanation remains intact.

## Limits

The AI sentence itself can still be wrong. The checked panel is a separate deterministic result, not a guarantee about arbitrary claims in model prose. It describes the current plan; editing the plan recomputes the evidence. The tutorial does not yet display this new panel. No additional real AI calls were needed to verify this deterministic preview correction.

Production Ready: dpl_3SVbBjLDp8iuEtktJSgdBkzCBLVu, https://delveworn-f33koyhkd-crypto-mickle.vercel.app. delveworn.app alias verified. Original production save read-only checked: chapter I, chamber 1, dark, turn 13, Milo free, health 40/40, energy 14, potions 3, trust 5. No actions taken in that expedition.
