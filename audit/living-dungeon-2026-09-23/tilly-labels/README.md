# Distinguish speaking from writing

- Voice bubble and its accessible name: **Speak with Tilly**. Returning microphone action: **Speak again**.
- Mobile text panel: **Write to Tilly**, without a misleading microphone symbol. Opening the writing panel cannot restart dictation after earlier microphone use. Explicit dictation remains available.
- Existing review, thinking and result labels are preserved.

Validation: TypeScript, ESLint, production build and diff checks passed. All 36 existing mobile/voice browser checks passed in Chromium and iPhone WebKit, including the strengthened regression for reopening writing after abandoned microphone permission. Narrow 320px screenshots were inspected; controls and labels fit. Browser media/provider replies are simulated, apart from the existing synthetic-audio browser encoder check. No real expedition save or live AI request was used.
