import { writeFile } from "node:fs/promises";
import { test, expect, type Page, type Route } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, newLivingSave, restoreSave, resolve, travelProposal, type Proposal } from "../../app/living-dungeon/journey/engine";
import { companyProposal } from "../../app/living-dungeon/journey/milo-company";
import { stageRoomTurn } from "../../app/living-dungeon/journey/interaction-staging";
import { beatDuration } from "../../app/living-dungeon/journey/room-events";
import { EXPEDITION_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY } from "../../app/living-dungeon/journey/save-keys";
import { SIDE_SAVE_KEY } from "../../app/living-dungeon/journey/side-trip";
import { INTRODUCTION_KEY } from "../../app/living-dungeon/journey/introduction";
import { append } from "../fixtures/journey-memory";
import { effect, proposal, loan, rescue } from "../fixtures/journey";

type PickupSound = { scheduledMs: number; startedMs?: number; audioState: string; roomActive?: boolean; completedPickupsAtStart?: number; stopped: boolean; ended: boolean };
type PickupProbe = { started: number; commits: number; plannerRequests: number; sounds: PickupSound[]; frames: { kind: string; text: string; ms: number }[]; completedPickups: { target: string; ms: number }[]; finishMs?: number; texts: string[] };
type VoiceHarness = { microphoneEnabled: boolean; pickup?: PickupProbe; emit(ms: number, volume?: number): void; microphoneStarts: number; microphoneStops: number; audioStarts: number; audioStops: number; effectStarts: number; injectEffectPCM: boolean; injectedEffectPCM: boolean; speechRequests: number; clicks: number; captureRate: number };
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
const world = async (page: Page) => restoreSave(JSON.parse((await saved(page))!))!;
const metrics = (page: Page) => page.evaluate(() => { const v = (window as unknown as { handsFreeTest: VoiceHarness }).handsFreeTest; return { microphoneStarts: v.microphoneStarts, microphoneStops: v.microphoneStops, microphoneEnabled: v.microphoneEnabled, audioStarts: v.audioStarts, audioStops: v.audioStops, effectStarts: v.effectStarts, injectedEffectPCM: v.injectedEffectPCM, speechRequests: v.speechRequests, clicks: v.clicks }; });
const emit = (page: Page, ms: number, volume = 0) => page.evaluate(({ms, volume}) => (window as unknown as { handsFreeTest: VoiceHarness }).handsFreeTest.emit(ms, volume), { ms, volume });
const listening = (page: Page) => expect(page.getByRole('button', {name:'End voice mode',exact:true})).toHaveAttribute('data-voice-state', 'Listening');

async function install(page: Page, options: { delayMs?: number; followMilo?: boolean; probePickups?: boolean; extraPreservedKeys?: string[] } = {}) {
  const initial = newLivingSave(); append(initial, loan); append(initial, rescue);
  if (options.followMilo) append(initial, companyProposal('follow'));
  await page.addInitScript(({raw, practiceKey, preserve, introKey, delayMs, probePickups}) => {
    localStorage.setItem(practiceKey, raw);
    for (const key of preserve) localStorage.setItem(key, `preserved:${key}`);
    localStorage.setItem(introKey, 'seen'); localStorage.setItem('delveworn-room-view-v1', 'room');
    crypto.getRandomValues = ((array: Uint32Array) => { array.fill(0); return array; }) as typeof crypto.getRandomValues;
    const state: VoiceHarness = { microphoneEnabled: false, emit() {}, microphoneStarts: 0, microphoneStops: 0, audioStarts: 0, audioStops: 0, effectStarts: 0, injectEffectPCM: false, injectedEffectPCM: false, speechRequests: 0, clicks: 0, captureRate: 48000 };
    Object.assign(window, { handsFreeTest: state }); document.addEventListener('click', () => state.clicks++);
    let input: ((event: {data: Float32Array}) => void) | null = null;
    const probe: PickupProbe | undefined = probePickups ? { started: 0, commits: 0, plannerRequests: 0, sounds: [], frames: [], completedPickups: [], texts: [] } : undefined;
    if (probe) {
      state.pickup = probe;
      const setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) { setItem.call(this, key, value); if (key === practiceKey && probe.started) probe.commits++; };
      let lastFrame = '', lastPickup = '';
      const observe = () => {
        if (!probe.started) return;
        const action = document.querySelector('[data-room-event]');
        const identity = action ? `${action.getAttribute('data-room-event')}:${action.textContent}` : '';
        if (identity === lastFrame) return;
        const ms = performance.now() - probe.started;
        if (lastPickup) probe.completedPickups.push({ target: lastPickup, ms });
        lastFrame = identity; lastPickup = '';
        if (action) {
          const kind = action.getAttribute('data-room-event')!;
          probe.frames.push({ kind, text: action.textContent ?? '', ms });
          if (kind === 'transfer') lastPickup = action.querySelector('[data-interaction-source="player"][data-interaction-motion="handover"]')?.getAttribute('data-interaction-target') ?? '';
        } else if (probe.frames.length && document.querySelector('[aria-label="Room playback"]')) probe.finishMs = ms;
      };
      new MutationObserver(observe).observe(document, { subtree: true, childList: true, attributes: true });
    }
    const track = { get enabled() { return state.microphoneEnabled; }, set enabled(value: boolean) { state.microphoneEnabled = value; }, stop() { state.microphoneStops++; state.microphoneEnabled = false; }, addEventListener() {}, getSettings() { return { echoCancellation: true }; } };
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => { state.microphoneStarts++; state.microphoneEnabled = true; return { getTracks: () => [track], getAudioTracks: () => [track] }; } } });
    Object.defineProperty(AudioContext.prototype, 'audioWorklet', { configurable: true, get() { return { addModule: async () => {} }; } });
    AudioContext.prototype.createMediaStreamSource = (() => ({ connect() {}, disconnect() {} })) as unknown as typeof AudioContext.prototype.createMediaStreamSource;
    class Worklet {
      port = { get onmessage() { return input; }, set onmessage(value) { input = value; }, close() {} };
      constructor(context: AudioContext) { state.captureRate = context.sampleRate; }
      connect() {} disconnect() {}
    }
    Object.defineProperty(window, 'AudioWorkletNode', { configurable: true, value: Worklet });
    state.emit = (ms, volume = 0) => {
      const size = Math.round(state.captureRate * 0.02);
      for (let frame = 0; frame < ms / 20; frame++) input?.({ data: Float32Array.from({ length: size }, (_, i) => (i % 2 ? volume : -volume)) });
    };
    setInterval(() => state.emit(100), 100); // Realistic live silent frames keep the device watchdog meaningful.
    const nativeStart = AudioBufferSourceNode.prototype.start, nativeStop = AudioBufferSourceNode.prototype.stop;
    const voiceContexts = new WeakSet<BaseAudioContext>(), soundRecords = new WeakMap<AudioBufferSourceNode, PickupSound>();
    AudioBufferSourceNode.prototype.start = function(...args) {
      const buffer = this.buffer;
      // Tilly's silent one-sample 24kHz unlock tags her context; ambient and
      // action sound buffers are never counted as speech onset.
      if (buffer?.length === 1 && buffer.numberOfChannels === 1 && buffer.sampleRate === 24000) voiceContexts.add(this.context);
      if (probe?.started && voiceContexts.has(this.context) && buffer && buffer.length > 1) {
        const first = buffer.getChannelData(0).findIndex(value => Math.abs(value) > .005);
        if (first >= 0) {
          const waitMs = Math.max(0, ((args[0] ?? this.context.currentTime) - this.context.currentTime) * 1000) + first / buffer.sampleRate / this.playbackRate.value * 1000;
          const sound: PickupSound = { scheduledMs: performance.now() - probe.started + waitMs, audioState: this.context.state, stopped: false, ended: false };
          probe.sounds.push(sound); soundRecords.set(this, sound);
          setTimeout(() => { if (!sound.stopped) { sound.startedMs = performance.now() - probe.started; sound.roomActive = !!document.querySelector('[data-room-event]'); sound.completedPickupsAtStart = probe.completedPickups.length; } }, waitMs);
          this.addEventListener('ended', () => { sound.ended = true; }, { once: true });
        }
      }
      if ((this.buffer?.length ?? 0) > 1) state.audioStarts++;
      const effect = !this.loop && !!this.buffer && this.buffer.length > 1 && this.buffer.duration < 2;
      const result = nativeStart.apply(this,args);
      if (effect) {
        state.effectStarts++;
        if (state.injectEffectPCM) {
          state.injectEffectPCM = false;
          // The native source is already scheduled. Deliver loud synthetic mic
          // input in the same event turn, before any React pause label updates.
          queueMicrotask(() => { state.emit(400, .9); state.emit(2400); state.injectedEffectPCM = true; });
        }
      }
      return result;
    };
    AudioBufferSourceNode.prototype.stop = function(...args) { const sound = soundRecords.get(this); if (sound) sound.stopped = true; state.audioStops++; return nativeStop.apply(this,args); };
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      if (String(url) === '/api/living-dungeon/journey' && probe) { probe.started ||= performance.now(); probe.plannerRequests++; }
      if (String(url) !== '/api/living-dungeon/speak') return originalFetch(url, init);
      state.speechRequests++;
      probe?.texts.push(JSON.parse(String(init?.body)).text);
      if (delayMs) await new Promise<void>((done, reject) => {
        const timer = setTimeout(done, delayMs);
        init?.signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new DOMException('aborted', 'AbortError')); }, { once: true });
      });
      if (delayMs && init?.signal?.aborted) throw new DOMException('aborted', 'AbortError');
      const pcm = new Uint8Array(24000 * 2 * 6), view = new DataView(pcm.buffer);
      for (let i = 0; i < pcm.length / 2; i++) view.setInt16(i * 2, Math.sin(i / 20) * 800, true);
      return new Response(pcm, { headers: { 'content-type': 'audio/pcm' } });
    };
  }, { raw: JSON.stringify(initial), practiceKey: GUIDE_SAVE_KEY, preserve: [SAVE_KEY, SIDE_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, ...(options.extraPreservedKeys ?? [])], introKey: INTRODUCTION_KEY, delayMs: options.delayMs ?? 0, probePickups: options.probePickups ?? false });
  await page.route('**/api/living-dungeon/speak', route => route.abort('blockedbyclient')); // Never permit an accidental paid fallback.
  await page.goto('/living-dungeon/learn');
  await expect(page.locator('[data-room-mode="immersive"]')).toBeVisible();
  await page.getByRole('button', {name:'Start voice play',exact:true}).click();
  await listening(page);
  return initial;
}
async function reply(route: Route, next: Proposal) {
  const request = route.request().postDataJSON(), current = restoreSave(request.save)!;
  await route.fulfill({ json: { source: 'ai', proposal: next, revision: current.turn, runId: current.runId, requestId: request.requestId } });
}
function speechInput(page: Page) {
  const texts: string[] = [], sent: string[] = [];
  const ready = page.route('**/api/living-dungeon/transcribe', async route => {
    await expect(route.request().headerValue('content-type')).resolves.toBe('audio/wav');
    const text = texts.shift(); if (!text) throw new Error('Unexpected transcription request: no utterance was scheduled'); sent.push(text);
    await route.fulfill({ json: {text} });
  });
  return { sent, async say(text: string) {
    // Normal requests follow the displayed listening state. Deliberate Tilly
    // interruption tests below still inject PCM directly while output plays.
    await ready; await listening(page); texts.push(text); await emit(page, 400, .08); await emit(page, 2400);
    await expect(page.getByLabel('What matters now')).toContainText(`Heard: “${text}”`);
  }, queue(text: string) { texts.push(text); } };
}
async function preserved(page: Page) {
  for (const key of [SAVE_KEY, SIDE_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY]) expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(`preserved:${key}`);
}

test('twenty synthetic utterances across two rooms need no further clicks and preserve every other save slot', async ({page}, info) => {
  test.setTimeout(120_000);
  const input = speechInput(page), requests: string[] = [];
  await page.route('**/api/living-dungeon/journey', async route => {
    const body = route.request().postDataJSON(); requests.push(body.text);
    if (body.text === 'Ask Gary about the stores') await reply(route, proposal([effect({ text: 'Kevin keeps supplies through that gate.' })]));
    else if (body.text === 'Go back to Kevin') await reply(route, travelProposal(restoreSave(body.save)!, 1));
    else if (body.text === 'Ask Kevin for his spare hammer') await reply(route, proposal([effect({ target:'kevin', text:'Take my spare hammer.' }), effect({kind:'move',target:'hammer',place:'player'})]));
    else throw new Error(`Unexpected creative request: ${body.text}`);
  });
  const initial = await install(page), startTurn = restoreSave(initial)!.turn;
  await emit(page, 40_000); expect(input.sent).toHaveLength(0);
  for (const text of ['Look at Gary','Back to the room','What am I carrying?','Next page','Show my promises','Back to the room','Walk over to Gary','A little to the left','Stop there','How do I play?','Next page','Next page','Skip the introduction']) await input.say(text);
  expect((await world(page)).turn).toBe(startTurn); expect(requests).toHaveLength(0);
  await input.say('Ask Gary about the stores'); await expect.poll(async () => (await world(page)).turn).toBe(startTurn+1);
  await input.say('Repeat that'); expect((await world(page)).turn).toBe(startTurn+1);
  await input.say('Go back to Kevin'); await expect.poll(async () => (await world(page)).room).toBe(1);
  await input.say('Look at Kevin'); await input.say('Back to the room');
  await input.say('Ask Kevin for his spare hammer'); await expect.poll(async () => (await world(page)).things.find(t=>t.id==='hammer')?.place).toBe('player');
  const painting = await page.locator('[data-room-painting]').boundingBox();
  expect(painting?.width).toBeGreaterThan((page.viewportSize()?.width ?? 1365) <= 700 ? (page.viewportSize()?.width ?? 320) * .8 : 450);
  await page.screenshot({path:info.outputPath('handsfree-room-two.png')});
  await input.say('End voice mode'); await expect(page.getByRole('button',{name:'Start voice play',exact:true})).toBeVisible();
  expect(input.sent).toHaveLength(20); expect(requests).toHaveLength(3);
  expect((await metrics(page)).clicks).toBe(1); expect((await metrics(page)).microphoneStarts).toBe(1); expect((await metrics(page)).microphoneStops).toBe(1);
  await preserved(page);
});

test('continuous voice play overlaps two pickups with 5000ms PCM preparation and keeps the same microphone', async ({page}, info) => {
  test.setTimeout(45_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const input = speechInput(page), requests: string[] = [], targets = ['water-jug', 'bell'];
  const take = proposal(targets.map(target => effect({kind:'move',target,place:'player'})), { understanding:'Take the water jug and brass bell.' });
  await page.route('**/api/living-dungeon/journey', async route => { requests.push(route.request().postDataJSON().text); await reply(route, take); });
  const extraKeys = [EXPEDITION_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY];
  const initial = await install(page, {delayMs:5000, followMilo:true, probePickups:true, extraPreservedKeys:extraKeys});
  const before = restoreSave(initial)!, outcome = resolve(before, take, 0), staged = stageRoomTurn(before, take, outcome);
  expect(outcome.success).toBe(true); expect(before.company?.status).toBe('following');
  expect(staged.beats.some(beat => beat.kind === 'approach' && beat.target === 'milo')).toBe(true);
  expect(staged.beats.reduce((ms, beat) => ms + beatDuration(beat), 0), 'both unheld pickups finish before delayed PCM arrives').toBeLessThan(5000);
  const expected = {...initial, entries:[...initial.entries, {proposal:take, roll:0, scene:staged.positions!}]};
  const probe = () => page.evaluate(() => (window as unknown as {handsFreeTest:VoiceHarness}).handsFreeTest.pickup!);
  await input.say('Take the water jug and brass bell');
  await expect.poll(async () => (await probe()).commits).toBe(1);
  await expect(page.getByLabel('Room playback')).toContainText('Preparing Tilly’s voice…');
  expect((await metrics(page)).microphoneEnabled).toBe(true);
  await expect.poll(async () => (await probe()).sounds.some(sound => sound.startedMs !== undefined), {timeout:12_000}).toBe(true);
  await expect.poll(async () => (await probe()).finishMs !== undefined, {timeout:12_000}).toBe(true);
  await listening(page);
  const measured = await probe(), sound = measured.sounds[0];
  await writeFile(info.outputPath('continuous-voice-pickup-clock.json'), JSON.stringify({measurement:'Synthetic microphone and mocked planner/PCM, native scheduled non-silent speech; no physical or acoustic test.', project:info.project.name, ...measured}, null, 2));
  await page.screenshot({path:info.outputPath('continuous-voice-pickup-finished.png')});
  expect(measured.sounds).toHaveLength(1); expect(sound.audioState).toBe('running'); expect(sound.ended).toBe(true);
  expect(sound.completedPickupsAtStart).toBeLessThan(2); expect(sound.roomActive).toBe(true);
  expect(measured.completedPickups.map(pickup => pickup.target)).toEqual(targets);
  expect(sound.startedMs!).toBeLessThan(measured.completedPickups[1].ms);
  expect(measured.texts).toEqual(['Water jug is now in your satchel. Brass bell is now in your satchel.']);
  expect(measured.plannerRequests).toBe(1); expect(measured.commits).toBe(1);
  expect((await metrics(page)).speechRequests).toBe(1);
  expect(JSON.parse((await saved(page))!)).toEqual(expected);
  expect(await world(page)).toEqual(restoreSave(expected));
  for (const target of targets) expect((await world(page)).things.find(thing=>thing.id===target)?.place).toBe('player');
  expect((await world(page)).things.find(thing=>thing.id==='key')?.place).toBe('gary');
  await input.say('Back to the room'); await listening(page);
  expect(input.sent).toEqual(['Take the water jug and brass bell','Back to the room']);
  expect(requests).toEqual(['Take the water jug and brass bell']);
  expect((await metrics(page)).clicks).toBe(1); expect((await metrics(page)).microphoneStarts).toBe(1); expect((await metrics(page)).microphoneStops).toBe(0); expect((await metrics(page)).microphoneEnabled).toBe(true);
  expect((await metrics(page)).speechRequests).toBe(1); expect((await probe()).commits).toBe(1); expect(JSON.parse((await saved(page))!)).toEqual(expected);
  await preserved(page);
  for (const key of extraKeys) expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(`preserved:${key}`);
  await input.say('End voice mode');
});

test('a real action cue holds synthetic mic input before React updates, then the same mic accepts fresh speech', async ({page}) => {
  const input = speechInput(page); let plans = 0;
  await page.route('**/api/living-dungeon/journey', async route => {
    plans++;
    await reply(route, proposal([effect({kind:'sound',target:'bell'})], {risk:'uncertain'}));
  });
  await install(page);
  await page.evaluate(() => { (window as unknown as {handsFreeTest:VoiceHarness}).handsFreeTest.injectEffectPCM = true; });
  await input.say('Ring the bell');
  await expect.poll(async () => (await metrics(page)).injectedEffectPCM).toBe(true);
  await expect(page.getByLabel('What matters now')).toContainText('Listening resumes after playback.');
  expect(input.sent).toEqual(['Ring the bell']);
  expect((await metrics(page)).effectStarts).toBeGreaterThan(0);
  await listening(page);
  expect(input.sent, 'held loud PCM never turns into a delayed transcription').toEqual(['Ring the bell']);
  await input.say('Look at Gary');
  expect(input.sent).toEqual(['Ring the bell','Look at Gary']);
  expect(plans).toBe(1);
  expect((await metrics(page)).microphoneStarts).toBe(1); expect((await metrics(page)).microphoneStops).toBe(0);
  await input.say('End voice mode'); await preserved(page);
});

test('a spoken change of mind cancels pending planning before transcript and refuses its delayed result', async ({page}) => {
  const input = speechInput(page); let late: Route | undefined; const requests: string[] = [];
  await page.route('**/api/living-dungeon/journey', async route => {
    const body = route.request().postDataJSON(); requests.push(body.text);
    if (body.text === 'Take the bell') { late = route; return; }
    await reply(route, proposal([effect({text:'I hear you. Keep the bell where it is.'})]));
  });
  const initial = await install(page), turn = restoreSave(initial)!.turn;
  await input.say('Take the bell'); await expect.poll(()=>Boolean(late)).toBe(true);
  const stops = (await metrics(page)).audioStops;
  input.queue('No, leave it on the table'); await emit(page, 180, .08);
  await expect(page.getByLabel('What matters now')).toContainText('You interrupted the pending idea');
  await reply(late!, proposal([effect({kind:'move',target:'bell',place:'player'})])).catch(()=>{});
  expect((await world(page)).turn).toBe(turn); expect((await world(page)).things.find(t=>t.id==='bell')?.place).toBe('table');
  await emit(page, 300, .08); await emit(page,2400);
  await expect(page.getByLabel('What matters now')).toContainText('Heard: “No, leave it on the table”');
  await expect.poll(async()=>(await world(page)).turn).toBe(turn+1);
  expect(requests).toEqual(['Take the bell','No, leave it on the table']); expect((await metrics(page)).audioStops).toBeGreaterThanOrEqual(stops);
  await input.say('End voice mode'); await preserved(page);
});

test('speech onset stops playing audio promptly; repeat and Stop never repeat a committed action', async ({page}) => {
  const input = speechInput(page); let requests=0;
  await page.route('**/api/living-dungeon/journey', async route=>{requests++;await reply(route,proposal([effect({text:'There are spare supplies in the stores. Keep your word to Kevin and he will listen.'})]));});
  await install(page); await input.say('Ask Gary about Kevin');
  await expect.poll(async()=>(await metrics(page)).audioStarts).toBeGreaterThan(0);
  const committed=await saved(page), stops=(await metrics(page)).audioStops;
  input.queue('Stop'); await emit(page,180,.08);
  await expect.poll(async()=>(await metrics(page)).audioStops).toBeGreaterThan(stops);
  await emit(page,300,.08);await emit(page,2400);await expect(page.getByLabel('What matters now')).toContainText('Stopped. Completed actions remain unchanged.');
  await input.say('Repeat that'); expect(await saved(page)).toBe(committed);expect(requests).toBe(1);
  await input.say('End voice mode');expect((await metrics(page)).clicks).toBe(1);await preserved(page);
});

test('a failed plan can be retried by voice exactly once without spending a turn on the failure',async({page})=>{
  const input=speechInput(page);const requests:string[]=[];
  await page.route('**/api/living-dungeon/journey',async route=>{
    const body=route.request().postDataJSON();requests.push(body.text);
    if(requests.length===1){await route.fulfill({status:503,json:{message:'Temporary failure'}});return;}
    await reply(route,proposal([effect({kind:'move',target:'bell',place:'player'})]));
  });
  const initial=await install(page),turn=restoreSave(initial)!.turn;
  await input.say('Take the bell');await expect(page.getByLabel('What matters now')).toContainText('Your idea is kept here');expect((await world(page)).turn).toBe(turn);
  await input.say('Try that again');await expect.poll(async()=>(await world(page)).things.find(t=>t.id==='bell')?.place).toBe('player');
  expect(requests).toEqual(['Take the bell','Take the bell']);expect((await world(page)).turn).toBe(turn+1);
  await input.say('End voice mode');expect((await metrics(page)).clicks).toBe(1);await preserved(page);
});

// This proves the shipped worklet loads under the app CSP and captures a local
// generated signal. It deliberately does not use a microphone or a paid service.
test('the real shipped AudioWorklet captures local PCM without feeding sound to its output', async ({page}) => {
  await page.route('**/api/living-dungeon/**',route=>route.abort('blockedbyclient'));
  await page.addInitScript(({introKey})=>{ localStorage.setItem(introKey,'seen');localStorage.setItem('delveworn-room-view-v1','room'); },{introKey:INTRODUCTION_KEY});
  await page.goto('/living-dungeon/learn');
  await page.evaluate(()=>{
    const result={frames:0,inputPeak:0,outputPeak:0,closed:false,error:''};Object.assign(window,{workletProof:result});
    document.addEventListener('click',function start(event){
      if(!(event.target instanceof Element)||event.target.closest('button')?.getAttribute('aria-label')!=='Help and options')return;
      document.removeEventListener('click',start);
      const context=new AudioContext({latencyHint:'interactive'});
      void(async()=>{
        await context.resume();await context.audioWorklet.addModule('/living-dungeon/voice-capture.js');
        const node=new AudioWorkletNode(context,'living-voice-capture'),oscillator=context.createOscillator(),gain=context.createGain(),output=context.createAnalyser();
        gain.gain.value=.1;oscillator.connect(gain);gain.connect(node);node.connect(output);output.connect(context.destination);
        node.port.onmessage=event=>{
          if(result.closed)return;result.frames++;
          for(const sample of event.data as Float32Array)result.inputPeak=Math.max(result.inputPeak,Math.abs(sample));
          const samples=new Float32Array(output.fftSize);output.getFloatTimeDomainData(samples);for(const sample of samples)result.outputPeak=Math.max(result.outputPeak,Math.abs(sample));
          if(result.frames>=3){result.closed=true;oscillator.stop();node.disconnect();void context.close();}
        };oscillator.start();
      })().catch(error=>{result.error=String(error);result.closed=true;void context.close();});
    });
  });
  await page.getByRole('button',{name:'Help and options',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {workletProof:{closed:boolean}}).workletProof.closed)).toBe(true);
  const proof=await page.evaluate(()=>(window as unknown as {workletProof:{frames:number;inputPeak:number;outputPeak:number;error:string}}).workletProof);
  expect(proof.error).toBe('');expect(proof.frames).toBeGreaterThanOrEqual(3);expect(proof.inputPeak).toBeGreaterThan(.05);expect(proof.outputPeak).toBe(0);
});

// A transformed visual bounding box is deliberately twice the layout size.
// Movement must still persist percentages of the room, not of the camera view.
test('camera zoom keeps walk retargeting and spoken Stop at the visible feet', async ({page}) => {
  const input = speechInput(page); let plans = 0;
  await page.route('**/api/living-dungeon/journey', route => { plans++; return route.abort('blockedbyclient'); });
  const initial = await install(page), turn = restoreSave(initial)!.turn;
  for (let i = 0; i < 4; i++) await input.say('Zoom in');
  const painting = page.locator('[data-room-painting]');
  await expect(painting).toHaveCSS('transform', 'matrix(2, 0, 0, 2, 0, 0)');
  const floor = page.getByRole('group', {name:/^Room floor\./});
  const player = page.getByRole('button', {name:'Inspect You',exact:true});
  const feet = () => player.evaluate(el => {
    const style = getComputedStyle(el), parent = el.parentElement!;
    return { left:parseFloat(style.left)/parent.clientWidth*100, top:parseFloat(style.top)/parent.clientHeight*100, width:parseFloat(style.width)/parent.clientWidth*100 };
  });
  // Pause the actual player route as soon as it is created. WebKit can delay
  // keyup beyond this short walk; automation timing must not finish the route
  // before we measure its visible feet. This changes only the visual clock.
  await page.evaluate(() => {
    const nativeAnimate = Element.prototype.animate;
    Element.prototype.animate = function(keyframes, options) {
      const motion = nativeAnimate.call(this, keyframes, options);
      if (this.matches('[data-scene-target="player"]') && Array.isArray(keyframes)
        && keyframes.length > 1 && keyframes.every(frame => typeof frame.left === 'string' && typeof frame.top === 'string')) {
        motion.pause(); motion.currentTime = Number(motion.effect!.getTiming().duration) * .35;
      }
      return motion;
    };
  });
  const before = await feet();
  const beforeWalkingEffects = (await metrics(page)).effectStarts;
  await floor.focus(); await page.keyboard.press('ArrowRight');
  await expect(player).toHaveAttribute('data-walking','true');
  const first = await player.evaluate(el => (el.getAnimations()[0].effect as KeyframeEffect).getKeyframes()[0]);
  expect(parseFloat(String(first.left))).toBeCloseTo(before.left,1);
  expect(parseFloat(String(first.top))).toBeCloseTo(before.top,1);
  const paused = await feet();
  await page.keyboard.press('ArrowDown');
  const redirected = await player.evaluate(el => (el.getAnimations()[0].effect as KeyframeEffect).getKeyframes()[0]);
  expect(parseFloat(String(redirected.left))).toBeCloseTo(paused.left,1);
  expect(parseFloat(String(redirected.top))).toBeCloseTo(paused.top,1);
  expect(parseFloat(String(redirected.width))).toBeCloseTo(paused.width,1);
  const stopped = await feet();
  expect((await metrics(page)).effectStarts, 'handsfree walking omits repeating footfalls so Stop remains available').toBe(beforeWalkingEffects);
  input.queue('Stop there'); await emit(page,180,.08);
  await expect(player).not.toHaveAttribute('data-walking','true');
  const checkpoint = (await world(page)).navigation!.point;
  expect(checkpoint.left).toBeCloseTo(stopped.left,1);
  expect(checkpoint.top).toBeCloseTo(stopped.top,1);
  await emit(page,300,.08); await emit(page,2400);
  await expect(page.getByLabel('What matters now')).toContainText('Stopped. Completed actions remain unchanged.');
  expect((await world(page)).turn).toBe(turn); expect(plans).toBe(0);
  await input.say('End voice mode'); await preserved(page);
});


test('button travel and helper actions keep the current voice session', async ({page}, info) => {
  const input = speechInput(page);
  await page.route('**/api/living-dungeon/journey', route => route.abort('blockedbyclient'));
  const initial = await install(page), turn = restoreSave(initial)!.turn;
  await input.say('Look at Milo');
  await page.getByRole('button', {name:'Milo, follow me', exact:true}).click();
  await expect.poll(async () => (await world(page)).turn).toBe(turn+1);
  expect((await metrics(page)).microphoneStops).toBe(0);
  await expect(page.getByRole('button', {name:'End voice mode',exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Journey',exact:true}).click();
  await page.getByRole('button', {name:'Go to Kevin’s Stores',exact:true}).click();
  await expect.poll(async () => (await world(page)).room).toBe(1);
  expect((await metrics(page)).microphoneStarts).toBe(1);
  expect((await metrics(page)).microphoneStops).toBe(0);
  // Hold the committed travel's presentation so natural playback completion
  // cannot hide a stale room when speech interrupts it.
  const playback = page.getByLabel('Room playback', {exact:true});
  await playback.getByRole('button', {name:'Pause',exact:true}).click();
  await expect(playback.getByRole('button', {name:'Play',exact:true})).toBeVisible();
  const committed = await saved(page);
  await input.say('Look at Kevin');
  await expect(page.getByRole('region', {name:'Look closer',exact:true})).toContainText('Kevin');
  await expect(page.locator('[data-room-painting]')).toHaveCSS('background-image', /kevin-room-v1\.webp/);
  await expect(page.locator('[data-scene-target="kevin"]')).toBeVisible();
  await expect(page.getByRole('status', {name:'Room action',exact:true})).toHaveCount(0);
  expect(await saved(page)).toBe(committed);
  await expect(page.getByRole('button', {name:'End voice mode',exact:true}).locator('small')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('voice-session-after-room-change.png')});
  await input.say('End voice mode');
  expect((await metrics(page)).microphoneStops).toBe(1);
  await preserved(page);
});

test('Escape closes details and Stop interrupts a typed plan without ending voice play', async ({page}) => {
  const input = speechInput(page); let late: Route | undefined;
  await page.route('**/api/living-dungeon/journey', route => { late = route; });
  await install(page);
  await page.getByRole('button', {name:'Things',exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', {name:'People & things',exact:true})).toHaveCount(0);
  expect((await metrics(page)).microphoneStops).toBe(0);
  await page.getByRole('button', {name:'Write',exact:true}).click();
  await page.locator('#journey-words').fill('Take the bell');
  await page.getByRole('button', {name:'Try this',exact:true}).click();
  await expect.poll(() => Boolean(late)).toBe(true);
  const before = await saved(page);
  await page.getByRole('button', {name:'Stop current action',exact:true}).click();
  await reply(late!, proposal([effect({kind:'move',target:'bell',place:'player'})])).catch(()=>{});
  await expect(page.getByRole('button', {name:'End voice mode',exact:true})).toBeVisible();
  expect((await metrics(page)).microphoneStops).toBe(0);
  expect(await saved(page)).toBe(before);
  await input.say('Look at Gary');
  await page.getByRole('button', {name:'End voice mode',exact:true}).click();
  await expect(page.getByRole('button', {name:'Start voice play',exact:true})).toBeVisible();
  await emit(page,400,.08);await emit(page,2400);
  expect(input.sent).toEqual(['Look at Gary']);
  expect((await metrics(page)).microphoneStarts).toBe(1);
  expect((await metrics(page)).microphoneStops).toBe(1);
  await preserved(page);
});

test('hiding the page closes voice input and rejects delayed words without automatically restarting', async ({page}) => {
  let late: Route | undefined; let plans = 0;
  await page.route('**/api/living-dungeon/transcribe', route => { late = route; });
  await page.route('**/api/living-dungeon/journey', route => { plans++; return route.abort('blockedbyclient'); });
  await install(page); const before = await saved(page);
  await emit(page,400,.08);await emit(page,2400);
  await expect.poll(() => Boolean(late)).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {configurable:true,get:()=>true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('button', {name:'Start voice play',exact:true})).toBeVisible();
  await late!.fulfill({json:{text:'Take the bell'}}).catch(()=>{});
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {configurable:true,get:()=>false});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await emit(page,400,.08);await emit(page,2400);
  await expect(page.getByRole('button', {name:'Start voice play',exact:true})).toBeVisible();
  expect((await metrics(page)).microphoneStarts).toBe(1);
  expect((await metrics(page)).microphoneStops).toBe(1);
  expect(plans).toBe(0);expect(await saved(page)).toBe(before);
  await preserved(page);
});


test('Stop rejects an in-flight transcript and the next utterance uses the same microphone', async ({page}) => {
  let late: Route | undefined; let transcriptions = 0, plans = 0;
  await page.route('**/api/living-dungeon/transcribe', route => {
    transcriptions++;
    if (transcriptions === 1) { late = route; return; }
    return route.fulfill({json:{text:'Look at Gary'}});
  });
  await page.route('**/api/living-dungeon/journey', route => { plans++; return route.abort('blockedbyclient'); });
  await install(page); const before = await saved(page);
  await emit(page,400,.08);await emit(page,2400);
  await expect.poll(() => Boolean(late)).toBe(true);
  await page.getByRole('button', {name:'Stop current action',exact:true}).click();
  await late!.fulfill({json:{text:'Take the bell'}}).catch(()=>{});
  await emit(page,400,.08);await emit(page,2400);
  await expect(page.getByLabel('What matters now')).toContainText('Heard: “Look at Gary”');
  expect((await metrics(page)).microphoneStarts).toBe(1);
  expect((await metrics(page)).microphoneStops).toBe(0);
  expect(transcriptions).toBe(2);expect(plans).toBe(0);expect(await saved(page)).toBe(before);
  await page.getByRole('button', {name:'End voice mode',exact:true}).click();
  expect((await metrics(page)).microphoneStops).toBe(1);
  await preserved(page);
});


test('unclear speech keeps listening and the next utterance needs no microphone restart', async ({page}) => {
  let transcriptions = 0, plans = 0;
  await page.route('**/api/living-dungeon/transcribe', route => {
    transcriptions++;
    return transcriptions === 1
      ? route.fulfill({status:422,json:{code:'no_speech',message:'No words were recognised.'}})
      : route.fulfill({json:{text:'Look at Gary'}});
  });
  await page.route('**/api/living-dungeon/journey', route => { plans++; return route.abort('blockedbyclient'); });
  await install(page); const before = await saved(page);
  await emit(page,400,.08);await emit(page,2400);
  await expect(page.getByLabel('What matters now').getByRole('alert')).toContainText('No clear words were heard. Still listening');
  await expect(page.getByRole('button', {name:'End voice mode',exact:true})).toContainText('Listening');
  await emit(page,40_000);
  expect(transcriptions).toBe(1);
  expect((await metrics(page)).microphoneStarts).toBe(1);
  expect((await metrics(page)).microphoneStops).toBe(0);
  await emit(page,400,.08);await emit(page,2400);
  await expect(page.getByLabel('What matters now')).toContainText('Heard: “Look at Gary”');
  expect(transcriptions).toBe(2);expect(plans).toBe(0);expect(await saved(page)).toBe(before);
  expect((await metrics(page)).microphoneStarts).toBe(1);
  expect((await metrics(page)).microphoneStops).toBe(0);
  await page.getByRole('button', {name:'End voice mode',exact:true}).click();
  expect((await metrics(page)).microphoneStops).toBe(1);
  await preserved(page);
});


for (const failure of [
  { code: 'transcription_access', status: 503, message: 'Voice input needs a service repair. Your draft is safe; type instead for now.', retry: true },
  { code: 'invalid_recording', status: 422, message: 'This recording could not be decoded. Record a new short idea or type instead; your draft is safe.', retry: false },
]) {
  test(`transcription ${failure.code} is readable and never retries or changes the world automatically`, async ({page}, info) => {
    let transcriptions = 0, plans = 0;
    await page.route('**/api/living-dungeon/transcribe', route => {
      transcriptions++;
      return transcriptions === 1
        ? route.fulfill({status:failure.status,json:failure})
        : route.fulfill({json:{text:'Look at Gary'}});
    });
    await page.route('**/api/living-dungeon/journey', route => { plans++; return route.abort('blockedbyclient'); });
    await install(page); const before = await saved(page);
    await emit(page,400,.08); await emit(page,2400);
    await expect(page.getByLabel('What matters now').getByRole('alert')).toHaveText(failure.message);
    const retry = page.getByRole('button',{name:'Retry kept request',exact:true});
    await expect(retry).toHaveCount(failure.retry ? 1 : 0);
    expect((await metrics(page)).microphoneStarts).toBe(1);
    expect((await metrics(page)).microphoneStops).toBe(1);
    await emit(page,40_000); expect(transcriptions).toBe(1);
    expect(plans).toBe(0); expect(await saved(page)).toBe(before);
    await page.screenshot({path:info.outputPath(`transcription-${failure.code}.png`)});
    if (failure.retry) {
      await retry.click();
      await expect(page.getByLabel('What matters now')).toContainText('Heard: “Look at Gary”');
      expect(transcriptions).toBe(2);
      expect((await metrics(page)).microphoneStarts).toBe(1);
    }
    expect(plans).toBe(0); expect(await saved(page)).toBe(before); await preserved(page);
  });
}
