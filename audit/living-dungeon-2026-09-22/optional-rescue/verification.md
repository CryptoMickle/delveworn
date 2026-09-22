# Keep the chosen rescue available after another report

Code 641bcd1. A report room's generic solved flag can mean that any report arrived. It does not mean the captive was freed or that their rescue was reported. Previously this flag hid both stages of the public rescue card.

The card now follows actual delivered rescue evidence instead. An unrelated report leaves the optional rescue available; copy explicitly says the route onward is already open and the rescue is optional. A witnessed rescue still offers delivery even if the generic room flag is set. The card stops when the actual rescue report arrived, the conduit/captive is unavailable, the player retreated or the expedition ended.

## Verification

- Six relevant unit tests pass, including a real journalled PROTECT/report sequence that solves the room while leaving the captive bound. Projection checks also cover a witnessed rescue with generic solved flag, retreat and defeat.
- Six PC/small-iPhone browser cases pass, including both existing explicit-request stages and the new optional rescue state. The browser fixture restores a real replayable save, not a forged DOM or synthetic stored state.
- TypeScript, ESLint and whitespace checks pass.
- Small-iPhone screenshot visually inspected: optional context, button and approval explanation are readable; no horizontal overflow. No automatic request or turn advancement.
- No engine, published scenario, save format, AI instructions or AI protocol changed in this delivery. Additional paid AI calls are unnecessary for this projection/UI fix.

Production Ready: dpl_BuVLM791S5Bo6FEAndrMz868iLHV, https://delveworn-5hn1qd4lv-crypto-mickle.vercel.app. delveworn.app alias verified. Original production save read-only checked: chamber 1, dark, turn 13, Milo free, health 40/40, energy 14, potions 3, trust 5. No actions taken in that expedition.
