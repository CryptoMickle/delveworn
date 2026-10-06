# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: journey-voice-pickup-overlap.spec.ts >> automatic multi-pickup narration overlaps collection with 5000ms PCM preparation
- Location: tests/e2e/journey-voice-pickup-overlap.spec.ts:120:38

# Error details

```
Error: expect(received).toBeLessThan(expected)

Expected: < 3307.2000000029802
Received:   5308.80000000447
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - navigation [ref=e3]:
      - link "← Delveworn" [ref=e4] [cursor=pointer]:
        - /url: /
      - generic [ref=e5]: EARLIER SAVED GAME
      - link "Saved games" [ref=e6] [cursor=pointer]:
        - /url: /living-dungeon/journeys
    - generic [ref=e7]:
      - generic [ref=e8]:
        - paragraph [ref=e9]: YOUR IDEAS CHANGE THE JOURNEY
        - heading "Try something of your own." [level=1] [ref=e10]
      - img "Tilly, your fairy companion" [ref=e11]
    - paragraph [ref=e12]: Tell Tilly your idea. Watch what changes, then choose your next move.
    - generic [ref=e13]:
      - button "Enter room view" [ref=e14] [cursor=pointer]
      - button "How to play" [ref=e15] [cursor=pointer]
      - list "Your journey" [ref=e16]:
        - listitem [ref=e17]: 1The Watch Room
        - listitem [ref=e18]: 2Kevin’s Stores
        - listitem [ref=e19]: 3The Listening Archive
        - listitem [ref=e20]: 4Echo’s Threshold
      - generic [ref=e21]:
        - button "Hide guidance" [ref=e22] [cursor=pointer]
        - generic [ref=e23]: Separate practice. Your expedition is unchanged.
    - region "Learn by trying" [ref=e24]:
      - paragraph [ref=e25]: YOUR IDEA IS THE STARTING POINT
      - heading "Build on what actually happened." [level=2] [ref=e26]
      - paragraph [ref=e27]: Look at what changed. What would you try next?
      - paragraph [ref=e28]: Bring Milo out with you. Talk, bargain, fight, combine materials or try a distraction. Describe what you do and what you hope it achieves. There is no required phrase or single solution.
      - list [ref=e29]:
        - listitem [ref=e30]: Tap a person or object to inspect it. Tap clear floor to walk. Both are free.
        - listitem [ref=e31]: Write to Tilly, dictate into the writing box, or tap her portrait to speak.
        - listitem [ref=e32]: “Try this” or sending your recording starts the attempt. Watch the room respond and the turn counter advance.
        - listitem [ref=e33]: If something is unclear, Tilly asks for a detail before acting. Check what changed, then choose your next idea.
      - paragraph [ref=e34]: Materials, health and promises matter. A risky idea can fail. Carried belongings follow you; things left in a room stay there.
      - paragraph [ref=e35]:
        - text: This earlier practice keeps its saved progress. You can
        - link "return to Living Dungeon" [ref=e36] [cursor=pointer]:
          - /url: /living-dungeon
        - text: at any time.
    - generic [ref=e37]:
      - text: Free Milo and find a way past Gary.
      - paragraph [ref=e38]: Milo insists his map is right. Gary insists nobody leaves. Tilly wants to hear your idea.
    - generic [ref=e39]:
      - region "Room and belongings" [ref=e40]:
        - generic "The room as it is now" [ref=e41]:
          - generic [ref=e42]:
            - generic [ref=e43]:
              - generic [ref=e44]: The Watch Room
              - generic [ref=e45]: Turn 5 · Suspicion 0/5
            - group "Room floor. Tap clear floor to walk. Use arrow keys or WASD when focused." [ref=e46]:
              - group "Worktable":
                - generic: WORKSPACE
              - button "Inspect You" [ref=e47] [cursor=pointer]
              - button "Inspect Gary" [ref=e48] [cursor=pointer]
              - button "Inspect Milo Wrongturn" [ref=e49] [cursor=pointer]
              - generic [aria-hidden]: You
              - generic [aria-hidden]: Gary
              - generic [aria-hidden]:
                - text: Milo
                - generic: Chained · locked
              - generic: ENTRANCE
              - button "Inspect Exit gate" [ref=e50] [cursor=pointer]:
                - generic: CLOSED
              - button "Inspect Wall torch" [ref=e51] [cursor=pointer]:
                - generic: WALL TORCH
          - generic [ref=e52]:
            - generic "Room playback" [ref=e53]:
              - status [ref=e54]: Turn 5 · Finished
              - generic [ref=e55]:
                - button "Playback speed" [ref=e56] [cursor=pointer]: 1×
                - button "Replay room action" [ref=e57] [cursor=pointer]
            - generic [ref=e58]: 2 water measures left
            - generic [ref=e61]: Locked iron chain. The Iron key opens the shackle; a suitable tool can force it in a bold attempt.
            - generic [ref=e62]: Belongs to Gary.
            - generic "Room conditions" [ref=e71]:
              - generic [ref=e72]: Lit
              - generic [ref=e73]: Free Milo and find a way past Gary.
            - generic [ref=e74]:
              - text: Find a person or object
              - combobox "Find a person or object" [ref=e75]:
                - option "Choose something to inspect" [selected]
                - option "Water jug — Your satchel"
                - option "You — Back of the room"
                - option "Gary — Near Milo"
                - option "Milo Wrongturn — Near Gary"
                - option "Iron key — Carried by Gary"
                - option "Exit gate — Exit"
                - option "Coil of rope — Your satchel"
                - option "Old cloak — Your satchel"
                - option "Loose planks — Your satchel"
                - option "Brass bell — Your satchel"
                - option "Wrapped cheese — Your satchel"
                - option "Chalk — Your satchel"
                - option "Wall torch — Back wall"
            - generic [ref=e76]: Looking costs nothing. Carried belongings are also in the list.
        - generic "Room outcome" [ref=e77]:
          - generic [ref=e78]: WHAT ACTUALLY HAPPENED
          - paragraph [ref=e79]: Water jug is now in your satchel. Brass bell is now in your satchel.
          - button "Full details" [ref=e80] [cursor=pointer]
        - region "Your health and combat" [ref=e81]:
          - generic [ref=e82]:
            - generic [ref=e83]: "You: 24/24 health"
            - generic [ref=e84]: Sword equipped
        - generic [ref=e85]:
          - heading "What you can work with" [level=2] [ref=e86]
          - paragraph [ref=e87]: Only carried belongings follow you. Everything else stays here until you return.
          - generic [ref=e88]:
            - button "Water jug Your satchel 2 water measures left" [ref=e89] [cursor=pointer]:
              - generic [ref=e90]: Water jug
              - generic [ref=e91]: Your satchel
              - generic [ref=e92]: 2 water measures left
            - button "Iron key Gary carries Belongs to Gary." [ref=e93] [cursor=pointer]:
              - generic [ref=e94]: Iron key
              - generic [ref=e95]: Gary carries
              - generic [ref=e96]: Belongs to Gary.
            - button "Exit gate Exit gate" [ref=e97] [cursor=pointer]:
              - generic [ref=e98]: Exit gate
              - generic [ref=e99]: Exit gate
            - button "Coil of rope Your satchel" [ref=e100] [cursor=pointer]:
              - generic [ref=e101]: Coil of rope
              - generic [ref=e102]: Your satchel
            - button "Old cloak Your satchel" [ref=e103] [cursor=pointer]:
              - generic [ref=e104]: Old cloak
              - generic [ref=e105]: Your satchel
            - button "Loose planks Your satchel" [ref=e106] [cursor=pointer]:
              - generic [ref=e107]: Loose planks
              - generic [ref=e108]: Your satchel
            - button "Brass bell Your satchel" [ref=e109] [cursor=pointer]:
              - generic [ref=e110]: Brass bell
              - generic [ref=e111]: Your satchel
            - button "Wrapped cheese Your satchel" [ref=e112] [cursor=pointer]:
              - generic [ref=e113]: Wrapped cheese
              - generic [ref=e114]: Your satchel
            - button "Chalk Your satchel" [ref=e115] [cursor=pointer]:
              - generic [ref=e116]: Chalk
              - generic [ref=e117]: Your satchel
            - button "Wall torch Back wall · burning" [ref=e118] [cursor=pointer]:
              - generic [ref=e119]: Wall torch
              - generic [ref=e120]: Back wall · burning
      - region "Your next attempt" [ref=e121]:
        - generic [ref=e122]:
          - region "Latest result" [ref=e123]:
            - status [ref=e124]:
              - paragraph [ref=e125]: WHAT ACTUALLY HAPPENED
              - paragraph [ref=e126]: Water jug is now in your satchel. Brass bell is now in your satchel.
            - group [ref=e127]:
              - generic "Last outcome" [ref=e128] [cursor=pointer]
          - heading "What do you try?" [level=2] [ref=e129]
          - generic [ref=e130]: Describe your action and what you hope it will do.
          - textbox "Describe your action and what you hope it will do." [ref=e131]:
            - /placeholder: Ask Gary what he wants in exchange for freeing Milo.
          - button "Try this" [disabled] [ref=e132]
          - button "🎙 Dictate your idea" [ref=e134] [cursor=pointer]
          - paragraph [ref=e135]: “Try this” sends your idea to Tilly. You can give several steps at once; they queue in order. She asks when something is unclear.
          - group [ref=e136]:
            - generic "What is sent and saved?" [ref=e137] [cursor=pointer]
          - group [ref=e138]:
            - generic "Need a starting idea?" [ref=e139] [cursor=pointer]
          - region "Action queue" [ref=e140]:
            - button "Queue next" [ref=e141] [cursor=pointer]
        - region "Travel between rooms" [ref=e142]:
          - paragraph [ref=e143]: TAKE YOUR CHOICES WITH YOU
          - heading "Beyond this room" [level=2] [ref=e144]
          - group "Travel to Kevin’s Stores" [ref=e145]:
            - paragraph [ref=e146]: Opening a watched gate is a bold attempt; win the watcher’s help or divert them first.
            - button "Go to Kevin’s Stores" [ref=e147] [cursor=pointer]
          - paragraph [ref=e148]: Travel advances time. Carried belongings come with you.
        - region "Your journey record" [ref=e149]:
          - region "Tilly’s lasting memories" [ref=e150]:
            - heading "What Tilly keeps in mind" [level=2] [ref=e151]
            - paragraph [ref=e152]: Preferences guide Tilly. They do not rewrite what happened.
            - text: A preference or correction
            - textbox "A preference or correction" [ref=e153]:
              - /placeholder: Avoid fire; I want to spare the guards.
            - button "Remember this · no turn" [disabled] [ref=e154]
          - paragraph [ref=e155]: Your belongings, promises and actual outcomes travel with you.
          - region "Journey memories" [ref=e156]:
            - group [ref=e157]:
              - generic "Important events" [ref=e158] [cursor=pointer]
            - group [ref=e159]:
              - generic "Recent outcomes" [ref=e160] [cursor=pointer]
            - group [ref=e161]:
              - generic "Words and advice" [ref=e162] [cursor=pointer]
            - group [ref=e163]:
              - generic "Full journey · 5 recorded outcomes" [ref=e164] [cursor=pointer]
            - group [ref=e165]:
              - generic "All words and advice · 0 entries" [ref=e166] [cursor=pointer]
    - generic [ref=e167]:
      - generic [ref=e168]:
        - text: Your own way through four rooms.
        - paragraph [ref=e169]: Dialogue, combat, materials and consequences. Some ideas need abilities this world does not yet have. Sending your action starts the attempt. Tilly asks when something is unclear.
        - paragraph [ref=e170]:
          - link "Saved games" [ref=e171] [cursor=pointer]:
            - /url: /living-dungeon/journeys
      - button "Start another approach" [ref=e173] [cursor=pointer]
    - complementary "Speak with Tilly":
      - button "Speak with Tilly" [ref=e174] [cursor=pointer]:
        - generic [ref=e175]:
          - text: Speak with Tilly
          - generic [aria-hidden] [ref=e176]: ✧
  - alert [ref=e177]
```

# Test source

```ts
  29  |   expect(calculatedMs).toBeLessThan(5000);
  30  |   await page.addInitScript(({ save, key, preservedKeys, sampleRate, delayMs, unavailable }) => {
  31  |     localStorage.setItem(key, JSON.stringify(save));
  32  |     for (const other of preservedKeys) localStorage.setItem(other, 'pickup-voice-other-save-preserved');
  33  |     crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues;
  34  |     const probe: PickupClock = { started: 0, events: [], texts: [], sounds: [], commits: 0, speechRequests: 0, plannerRequests: 0, speechAborts: 0, lastFrame: '', frameCount: 0 };
  35  |     Object.assign(window, { pickupClock: probe });
  36  |     const ms = () => performance.now() - probe.started;
  37  |     const mark = (kind: string, text?: string) => { if (probe.started) probe.events.push({ kind, ms: ms(), ...(text ? { text } : {}) }); };
  38  |     document.addEventListener('click', event => {
  39  |       const element = (event.target as Element | null)?.closest('button');
  40  |       const label = element?.getAttribute('aria-label') ?? element?.textContent?.trim();
  41  |       if (label === 'Send to Tilly') { probe.started = performance.now(); mark('send'); }
  42  |     }, true);
  43  |     Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
  44  |     class Recorder {
  45  |       static isTypeSupported() { return true; }
  46  |       state = 'inactive'; mimeType = 'audio/mp4';
  47  |       ondataavailable?: (event: { data: Blob }) => void; onstop?: () => void;
  48  |       start() { this.state = 'recording'; }
  49  |       stop() { this.state = 'inactive'; queueMicrotask(() => { this.ondataavailable?.({ data: new Blob([new Uint8Array(96)], { type: this.mimeType }) }); this.onstop?.(); }); }
  50  |     }
  51  |     Object.defineProperty(window, 'MediaRecorder', { configurable: true, value: Recorder });
  52  |     const setItem = Storage.prototype.setItem;
  53  |     Storage.prototype.setItem = function (name, value) { setItem.call(this, name, value); if (name === key && probe.started) { probe.commits++; mark('save'); } };
  54  |     const observe = () => {
  55  |       if (!probe.started) return;
  56  |       const action = document.querySelector('[data-room-event]');
  57  |       if (action) {
  58  |         const identity = `${action.getAttribute('data-room-event')}:${action.textContent}`;
  59  |         if (identity !== probe.lastFrame) { probe.lastFrame = identity; probe.frameCount++; probe.firstFrameMs ??= ms(); mark(`room:${action.getAttribute('data-room-event')}`, action.textContent ?? ''); }
  60  |       } else if (probe.frameCount && probe.finishMs === undefined && document.querySelector('[aria-label="Room playback"]')) { probe.finishMs = ms(); mark('room:finished'); }
  61  |     };
  62  |     new MutationObserver(observe).observe(document, { subtree: true, childList: true, attributes: true });
  63  |     const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
  64  |     const voiceContexts = new WeakSet<BaseAudioContext>(), soundRecords = new WeakMap<AudioBufferSourceNode, Sound>();
  65  |     AudioBufferSourceNode.prototype.start = function (...args) {
  66  |       const buffer = this.buffer;
  67  |       if (buffer?.length === 1 && buffer.numberOfChannels === 1 && buffer.sampleRate === sampleRate) voiceContexts.add(this.context);
  68  |       if (voiceContexts.has(this.context) && buffer && buffer.length > 1 && probe.started) {
  69  |         const first = buffer.getChannelData(0).findIndex(value => Math.abs(value) > .005);
  70  |         if (first >= 0) {
  71  |           const waitMs = Math.max(0, ((args[0] ?? this.context.currentTime) - this.context.currentTime) * 1000) + first / buffer.sampleRate / this.playbackRate.value * 1000;
  72  |           const sound: Sound = { scheduledMs: ms() + waitMs, ended: false, stopped: false, audioState: this.context.state };
  73  |           probe.sounds.push(sound); soundRecords.set(this, sound); mark('audio:scheduled');
  74  |           setTimeout(() => { if (!sound.stopped) { sound.startedMs = ms(); sound.roomActive = !!document.querySelector('[data-room-event]'); mark('audio:first-sound'); } }, waitMs);
  75  |           this.addEventListener('ended', () => { sound.ended = true; mark('audio:ended'); }, { once: true });
  76  |         }
  77  |       }
  78  |       return start.apply(this, args);
  79  |     };
  80  |     AudioBufferSourceNode.prototype.stop = function (...args) { const sound = soundRecords.get(this); if (sound) { sound.stopped = true; mark('audio:stopped'); } return stop.apply(this, args); };
  81  |     const original = window.fetch.bind(window);
  82  |     window.fetch = async (url, init) => {
  83  |       const path = String(url);
  84  |       if (path === '/api/living-dungeon/journey') { probe.plannerRequests++; mark('planner:start'); return original(url, init); }
  85  |       if (path !== '/api/living-dungeon/speak') return original(url, init);
  86  |       probe.speechRequests++; probe.texts.push(JSON.parse(String(init?.body)).text); mark('speech:request');
  87  |       await new Promise<void>((done, reject) => {
  88  |         const timer = setTimeout(done, delayMs);
  89  |         init?.signal?.addEventListener('abort', () => { clearTimeout(timer); probe.speechAborts++; mark('speech:aborted'); reject(new DOMException('aborted', 'AbortError')); }, { once: true });
  90  |       });
  91  |       if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError');
  92  |       if (unavailable) return new Response(JSON.stringify({ message: 'Voice is unavailable. Your pickup is unchanged.' }), { status: 503, headers: { 'content-type': 'application/json' } });
  93  |       const samples = sampleRate * 8, pcm = new Uint8Array(samples * 2), view = new DataView(pcm.buffer);
  94  |       for (let index = 0; index < samples; index++) view.setInt16(index * 2, 6000, true);
  95  |       mark('speech:pcm');
  96  |       return new Response(pcm, { headers: { 'content-type': 'audio/pcm' } });
  97  |     };
  98  |   }, { save, key: GUIDE_SAVE_KEY, preservedKeys: [SAVE_KEY, EXPEDITION_SAVE_KEY, HEART_SAVE_KEY], sampleRate: VOICE_SAMPLE_RATE, delayMs, unavailable });
  99  |   await page.route('**/api/living-dungeon/**', route => {
  100 |     if (route.request().url().endsWith('/transcribe')) return route.fulfill({ json: { text: 'Pick up everything still loose in the room.' } });
  101 |     if (!route.request().url().endsWith('/journey')) return route.abort();
  102 |     const body = route.request().postDataJSON(), current = restoreSave(body.save)!;
  103 |     return route.fulfill({ json: { source: 'ai', proposal: pickup, revision: current.turn, runId: current.runId, requestId: body.requestId } });
  104 |   });
  105 |   await page.goto('/living-dungeon/learn');
  106 |   await page.getByRole('button', { name: 'Speak with Tilly', exact: true }).click();
  107 |   await bubble(page).getByRole('button', { name: 'Start talking', exact: true }).click();
  108 |   await bubble(page).getByRole('button', { name: 'Send to Tilly', exact: true }).click();
  109 |   await expect.poll(async () => (await clock(page)).commits).toBe(1);
  110 |   return { save, outcome, calculatedMs };
  111 | }
  112 | async function committed(page: Page, expected: ReturnType<typeof resolve>) {
  113 |   const raw = await rawSave(page), world = restoreSave(JSON.parse(raw!))!;
  114 |   expect(world.turn).toBe(expected.world.turn);
  115 |   for (const id of remaining) expect(world.things.find(thing => thing.id === id)!.place).toBe('player');
  116 |   expect(world.things.find(thing => thing.id === 'key')!.place).toBe('gary');
  117 |   for (const key of [SAVE_KEY, EXPEDITION_SAVE_KEY, HEART_SAVE_KEY]) expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe('pickup-voice-other-save-preserved');
  118 |   return raw;
  119 | }
  120 | for (const delayMs of [0, 5000]) test(`automatic multi-pickup narration overlaps collection with ${delayMs}ms PCM preparation`, async ({ page }, info) => {
  121 |   const { outcome, calculatedMs } = await setup(page, delayMs);
  122 |   await expect.poll(async () => (await clock(page)).sounds.some(sound => sound.startedMs !== undefined), { timeout: 15_000 }).toBe(true);
  123 |   await expect.poll(async () => (await clock(page)).finishMs !== undefined, { timeout: 15_000 }).toBe(true);
  124 |   const measured = await record(page, info, `overlap-${delayMs}`), sound = measured.sounds[0];
  125 |   expect(measured.texts).toEqual(['Water jug is now in your satchel. Brass bell is now in your satchel.']);
  126 |   expect(measured.events.filter(event => event.kind === 'room:transfer').map(event => event.text)).toEqual(['Water jug · Your satchel', 'Brass bell · Your satchel']);
  127 |   expect(measured.plannerRequests).toBe(1); expect(measured.speechRequests).toBe(1); expect(measured.commits).toBe(1);
  128 |   expect(sound.audioState).toBe('running');
> 129 |   expect(sound.startedMs!).toBeLessThan(measured.finishMs!);
      |                            ^ Error: expect(received).toBeLessThan(expected)
  130 |   expect(sound.roomActive).toBe(true);
  131 |   expect(measured.finishMs! - measured.firstFrameMs!).toBeGreaterThanOrEqual(calculatedMs - 150);
  132 |   await committed(page, outcome);
  133 | });
  134 | test('room pause and replay never duplicate narration; explicit voice stop preserves the committed pickups', async ({ page }, info) => {
  135 |   const { outcome } = await setup(page), controls = page.getByLabel('Room playback');
  136 |   await expect.poll(async () => (await clock(page)).sounds.some(sound => sound.startedMs !== undefined)).toBe(true);
  137 |   await controls.getByRole('button', { name: 'Pause', exact: true }).click();
  138 |   const label = await page.locator('[data-room-event]').textContent(), saved = await committed(page, outcome);
  139 |   await page.waitForTimeout(300); expect(await page.locator('[data-room-event]').textContent()).toBe(label);
  140 |   expect((await clock(page)).sounds[0].stopped).toBe(false);
  141 |   await page.getByRole('button', { name: 'Speak with Tilly', exact: true }).click();
  142 |   await bubble(page).getByRole('button', { name: 'Stop voice', exact: true }).click();
  143 |   await expect.poll(async () => (await clock(page)).sounds[0].stopped).toBe(true);
  144 |   await bubble(page).getByRole('button', { name: 'Close Tilly’s voice conversation', exact: true }).click();
  145 |   await controls.getByRole('button', { name: 'Done', exact: true }).click();
  146 |   await controls.getByRole('button', { name: 'Replay room action', exact: true }).click();
  147 |   await controls.getByRole('button', { name: 'Done', exact: true }).click();
  148 |   const measured = await record(page, info, 'pause-stop-replay');
  149 |   expect(measured.speechRequests).toBe(1); expect(measured.plannerRequests).toBe(1); expect(measured.commits).toBe(1); expect(await rawSave(page)).toBe(saved);
  150 | });
  151 | test('stopping pending pickup speech prevents late audio and leaves the resolved room replayable', async ({ page }, info) => {
  152 |   const { outcome } = await setup(page, 5000), saved = await committed(page, outcome);
  153 |   await expect.poll(async () => (await clock(page)).speechRequests).toBe(1);
  154 |   await page.getByRole('button', { name: 'Speak with Tilly', exact: true }).click();
  155 |   await bubble(page).getByRole('button', { name: 'Cancel voice', exact: true }).click();
  156 |   await bubble(page).getByRole('button', { name: 'Close Tilly’s voice conversation', exact: true }).click();
  157 |   await expect.poll(async () => (await clock(page)).finishMs !== undefined).toBe(true);
  158 |   await page.waitForTimeout(5100);
  159 |   const controls = page.getByLabel('Room playback');
  160 |   await controls.getByRole('button', { name: 'Replay room action', exact: true }).click();
  161 |   await controls.getByRole('button', { name: 'Done', exact: true }).click();
  162 |   const measured = await record(page, info, 'stop-before-first-sound');
  163 |   expect(measured.sounds).toHaveLength(0); expect(measured.speechAborts).toBe(1); expect(measured.speechRequests).toBe(1); expect(measured.commits).toBe(1); expect(await rawSave(page)).toBe(saved);
  164 | });
  165 | test('unavailable pickup speech lets the room finish without another action or hidden audio request', async ({ page }, info) => {
  166 |   const { outcome } = await setup(page, 0, true);
  167 |   await expect.poll(async () => (await clock(page)).finishMs !== undefined).toBe(true);
  168 |   await expect(page.getByRole('button', { name: 'Hear reply again', exact: true })).toBeVisible();
  169 |   const measured = await record(page, info, 'voice-unavailable');
  170 |   expect(measured.sounds).toHaveLength(0); expect(measured.speechRequests).toBe(1); expect(measured.plannerRequests).toBe(1); expect(measured.commits).toBe(1); await committed(page, outcome);
  171 | });
  172 | 
```