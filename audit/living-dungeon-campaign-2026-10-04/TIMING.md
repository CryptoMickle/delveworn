# Timing baseline and provisional budgets

Measured against runtime `d2dfe5e` on the local development server, with a synthetic fresh campaign, a safe wait action, no TTS and an intercepted provider. One recorded sample per profile. The request is held until the considering-feedback is visible, then released; this measures UI and playback overhead, **not real model speed or physical iPhone performance**. The visible change is the first actual room-playback event. The full animation completes naturally, without Done or 2x.

| Profile | Input to feedback | Input to controlled reply release | Input to first room event | Input to playback end |
| --- | --- | --- | --- | --- |
| Desktop Chromium | 141 ms | 144 ms | 233 ms | 2086 ms |
| iPhone WebKit emulation | 97 ms | 108 ms | 217 ms | 2066 ms |

Raw values are stored under `timing/*/input-playback-timing.json`; the two checks passed in `timing.log`. Do not combine their values with the separately measured provider request to invent an end-to-end live voice measurement.

Provisional engineering budgets for comparable local runs: feedback under 250 ms; post-response room presentation under 250 ms; this routine wait animation under 2.5 seconds from submission when its reply is immediately released. Existing generous CI timeout remains a hang detector, not this performance target. Both recorded samples meet these budgets. With one sample per profile these are candidate budgets, not percentile guarantees. Investigate a repeated overrun before altering animations, model settings or voice pacing; record at least ten comparable samples before reporting a percentile.

The bounded real AI runner separately records each request's Server-Timing for replay, authorization, context, provider and journey, plus CLI elapsed time. Those calls use different scenario lengths and are not a before/after performance comparison. The first creative request took 4,920 ms provider time and 5,138 ms server journey time, then returned a clarification. Network and CLI overhead made its total 8,605 ms. A fast refusal is not a successful creative interaction.

Real microphone, streamed audible Marin, device latency and complete live voice-to-room-loop measurement are **NOT RUN**. Marin, models and quotas are unchanged.

## Actual remaining server calls

| Check | Provider | Server journey | CLI elapsed |
| --- | --- | --- | --- |
| dated-source | 2690 ms | 4062 ms | 7150 ms |
| milos-account | 3225 ms | 4343 ms | 6928 ms |
| informed-short-ending | 1975 ms | 4509 ms | 7108 ms |

These are synthetic checkpoints with different journal lengths. The longest replay portion was 2,319 ms at the lift. This is a small diagnostic sample, not a production percentile or complete audible interaction.
