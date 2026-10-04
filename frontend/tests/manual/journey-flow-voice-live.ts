/** Opt-in transport check only. One fixed synthetic Marin reply -> one WAV/STT
 * request, no microphone, audible assessment, planner, game action or save.
 * Authoring/importing this file without the explicit flag sends nothing.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceWav } from '../../app/living-dungeon/journey/voice-activity';
import { parseVoiceCommand } from '../../app/living-dungeon/journey/voice-commands';
import { VOICE_SAMPLE_RATE } from '../../app/living-dungeon/journey/voice-audio';

type Usage = { planningRequests: number; planningProviders: number; transcriptionAttempts: number; speechAttempts: number; speechSeconds: number };
type Budget = { scope: string; limits: Usage; used: Usage; known: boolean; records: Record<string, unknown>[] };
type Transport = { status: number; contentType: string; voiceAttempts: number | null; serverTiming: string; body: Buffer; cliElapsedMs: number; firstStdoutBodyMs: number | null; curlFirstResponseByteMs: number | null; curlTotalMs: number | null };
const TEXT = 'Look at Gary. Show my satchel.';
const RESERVED_SPEECH_ATTEMPTS = 2, RESERVED_SPEECH_SECONDS = 42;
const AUDIO_BYTE_LIMIT = 1_000_000;
function headerValue(headers: string, name: string) { return [...headers.matchAll(new RegExp(`^${name}:\\s*(.+)$`, 'gim'))].at(-1)?.[1].trim() ?? ''; }

async function main() {
  const base = process.env.LIVING_LIVE_BASE, output = process.env.LIVING_LIVE_OUTPUT, cli = process.env.LIVING_VERCEL_CLI;
  assert.ok(process.env.LIVING_REAL_FLOW_VOICE === 'true' && base && output && cli, 'Explicit LIVING_REAL_FLOW_VOICE=true, isolated candidate, new output and Vercel CLI entry required. No request sent.');
  const url = new URL(base);
  assert.ok(url.protocol === 'https:' && /^delveworn-[a-z0-9-]+\.vercel\.app$/.test(url.hostname) && !url.username && !url.password && !url.search && !url.hash && ['', '/'].includes(url.pathname), 'Only an isolated Delveworn Vercel candidate is allowed.');
  assert.ok(existsSync(cli), 'The configured Vercel CLI Node entry must exist.');
  assert.ok(!existsSync(output) && !existsSync(`${output}.assets`), 'Evidence already exists. Do not overwrite or repeat a paid run.');
  const budgetPath = process.env.LIVING_PAID_BUDGET ?? resolve(dirname(fileURLToPath(import.meta.url)), '../../../audit/living-dungeon-flow-2026-10-04/PAID_CHECK_BUDGET.json');
  assert.ok(existsSync(budgetPath), 'The shared paid-check ledger must already exist.');
  const lockPath = `${budgetPath}.lock`, lock = openSync(lockPath, 'wx');
  const runId = `flow-voice-${randomUUID()}`, dir = mkdtempSync(join(tmpdir(), 'flow-voice-live-'));
  let budget: Budget | undefined, record: Record<string, unknown> | undefined;
  let complete = false, failure: string | null = null;
  const checks: Record<string, unknown>[] = [];
  const writeBudget = () => { const temporary = `${budgetPath}.${process.pid}.tmp`; writeFileSync(temporary, JSON.stringify(budget, null, 2)); renameSync(temporary, budgetPath); };
  const write = () => writeFileSync(output, JSON.stringify({ runId, base, purpose: 'Real backend transport only, fixed synthetic words. No game command is executed.', text: TEXT, complete, failure, planningRequests: 0, executedCommands: 0, physicalMicrophone: false, audibleVoiceAssessment: false, physicalIPhone: false, checks }, null, 2));
  async function request(route: string, contentType: string, input: string, label: string, byteLimit: number): Promise<Transport> {
    const headersFile = join(dir, `${label}.headers`);
    const args = [cli!, 'curl', route, '--deployment', base!, '--scope', 'crypto-mickle', '--', '--silent', '--show-error', '--no-buffer', '--max-time', '35', '--request', 'POST', '--header', `Origin: ${url.origin}`, '--header', `Content-Type: ${contentType}`, '--data-binary', `@${input}`, '--dump-header', headersFile, '--write-out', '%{stderr}\nVOICE_CURL_TIMING:{"first":%{time_starttransfer},"total":%{time_total}}\n'];
    const started = performance.now(); let firstBody: number | null = null, stderr = '', received = 0;
    const chunks: Buffer[] = [];
    await new Promise<void>((resolveRequest, reject) => {
      const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      const timer = setTimeout(() => { child.kill('SIGTERM'); reject(new Error('Transport timed out; usage is unknown. Stop without retry.')); }, 45_000);
      child.stdout.on('data', (data: Buffer) => {
        firstBody ??= performance.now() - started; received += data.length;
        if (received > byteLimit) { child.kill('SIGTERM'); clearTimeout(timer); reject(new Error('Response exceeded the recorded limit; usage is unknown. Stop without retry.')); return; }
        chunks.push(data);
      });
      child.stderr.on('data', (data: Buffer) => { if (stderr.length < 20_000) stderr += data.toString('utf8'); });
      child.on('error', () => { clearTimeout(timer); reject(new Error('The Vercel transport could not finish; usage is unknown. Stop without retry.')); });
      child.on('close', code => { clearTimeout(timer); if (code === 0) resolveRequest(); else reject(new Error('The Vercel transport ended without confirmed completion; usage is unknown. Stop without retry.')); });
    });
    const headers = readFileSync(headersFile, 'utf8');
    const status = Number([...headers.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
    const attempts = headerValue(headers, 'x-voice-attempts');
    const timingRaw = [...stderr.matchAll(/VOICE_CURL_TIMING:(\{[^\n]+\})/g)].at(-1)?.[1];
    const timing = timingRaw ? JSON.parse(timingRaw) as { first: number; total: number } : null;
    return { status, contentType: headerValue(headers, 'content-type').split(';')[0], voiceAttempts: /^\d+$/.test(attempts) ? Number(attempts) : null, serverTiming: headerValue(headers, 'server-timing'), body: Buffer.concat(chunks), cliElapsedMs: performance.now() - started, firstStdoutBodyMs: firstBody, curlFirstResponseByteMs: timing && Number.isFinite(timing.first) ? timing.first * 1000 : null, curlTotalMs: timing && Number.isFinite(timing.total) ? timing.total * 1000 : null };
  }
  try {
    budget = JSON.parse(readFileSync(budgetPath, 'utf8')) as Budget;
    assert.equal(budget.known, true, 'Shared usage is unknown. No further paid request is allowed.');
    for (const key of ['planningRequests','planningProviders','transcriptionAttempts','speechAttempts','speechSeconds'] as const) {
      assert.ok(Number.isFinite(budget.used[key]) && budget.used[key] >= 0 && Number.isFinite(budget.limits[key]) && budget.limits[key] >= budget.used[key], `Invalid ${key} ledger.`);
    }
    assert.ok(Array.isArray(budget.records));
    assert.ok(budget.used.speechAttempts + RESERVED_SPEECH_ATTEMPTS <= budget.limits.speechAttempts && budget.used.speechSeconds + RESERVED_SPEECH_SECONDS <= budget.limits.speechSeconds, 'Insufficient headroom for two bounded TTS attempts.');
    assert.ok(budget.used.transcriptionAttempts + 1 <= budget.limits.transcriptionAttempts, 'No transcription headroom.');
    mkdirSync(`${output}.assets`); write();
    const speechInput = join(dir, 'speech.json'); writeFileSync(speechInput, JSON.stringify({ text: TEXT, voice: 'marin', format: 'pcm' }));
    record = { runId, kind: 'speech', outcome: 'reserved', requestedText: TEXT, reservedAttempts: RESERVED_SPEECH_ATTEMPTS, reservedSeconds: RESERVED_SPEECH_SECONDS, startedAt: new Date().toISOString() };
    budget.records.push(record); budget.used.speechAttempts += RESERVED_SPEECH_ATTEMPTS; budget.used.speechSeconds += RESERVED_SPEECH_SECONDS; budget.known = false; writeBudget();
    const speech = await request('/api/living-dungeon/speak', 'application/json', speechInput, 'speech', AUDIO_BYTE_LIMIT);
    const { body: pcm, ...speechTiming } = speech;
    checks.push({ kind: 'speech', ...speechTiming, timingMeaning: 'curl first response byte includes headers; firstStdoutBodyMs observes the first body bytes relayed by Vercel CLI. Server-Timing records server header/PCM phases. None measures first audible playback.', bytes: pcm.length }); write();
    assert.ok(speech.voiceAttempts !== null && speech.voiceAttempts >= 0 && speech.voiceAttempts <= 2, 'Missing/invalid TTS attempt header. Shared usage remains unknown; no retry.');
    budget.used.speechAttempts -= RESERVED_SPEECH_ATTEMPTS - speech.voiceAttempts; record.observedAttempts = speech.voiceAttempts;
    if (speech.voiceAttempts === 0) { budget.used.speechSeconds -= RESERVED_SPEECH_SECONDS; budget.known = true; record.outcome = 'no-provider-attempt'; writeBudget(); throw new Error('Speech stopped before a provider attempt. No automatic retry.'); }
    assert.equal(speech.status, 200, 'Speech did not return success. Shared generation duration remains unknown.');
    assert.equal(speech.contentType, 'audio/pcm'); assert.ok(pcm.length >= 64 && pcm.length % 2 === 0);
    const seconds = pcm.length / 2 / VOICE_SAMPLE_RATE;
    writeFileSync(`${output}.assets/marin-synthetic.pcm`, pcm);
    record.receivedSeconds = seconds; record.outcome = 'received';
    if (speech.voiceAttempts === 2) {
      record.outcome = 'received-with-unseen-retry-duration'; writeBudget();
      throw new Error('Two TTS attempts were observed, but the first attempt audio duration is unseen. Shared usage remains unknown; stop before transcription, with no retry.');
    }
    budget.used.speechSeconds -= RESERVED_SPEECH_SECONDS - seconds; budget.known = true; writeBudget();
    const floats = new Float32Array(pcm.length / 2); for (let i = 0; i < floats.length; i++) floats[i] = pcm.readInt16LE(i * 2) / 32768;
    const wav = voiceWav(floats, VOICE_SAMPLE_RATE), wavPath = `${output}.assets/marin-synthetic-16k.wav`;
    writeFileSync(wavPath, Buffer.from(await wav.arrayBuffer()));
    assert.ok(wav.size < 2_000_000);
    record = { runId, kind: 'transcription', outcome: 'reserved', reservedAttempts: 1, startedAt: new Date().toISOString() };
    budget.records.push(record); budget.used.transcriptionAttempts++; budget.known = false; writeBudget();
    const transcription = await request('/api/living-dungeon/transcribe', 'audio/wav', wavPath, 'transcription', 20_000);
    const { body: body, ...transcriptionTiming } = transcription;
    checks.push({ kind: 'transcription', ...transcriptionTiming, bytes: body.length }); write();
    assert.equal(transcription.status, 200, 'Transcription did not return success. Its provider usage is not confirmed; stop without retry.');
    const reply = JSON.parse(body.toString('utf8')) as { text?: unknown }; assert.ok(typeof reply.text === 'string' && reply.text.length > 0 && reply.text.length <= 1000);
    budget.known = true; record.outcome = 'received'; record.observedAttempts = 1; record.text = reply.text; writeBudget();
    const segments = reply.text.split(/(?=show\s+my\s+satchel)/i).map(part=>part.trim().replace(/[.,!?]+$/g,'')).filter(Boolean);
    const commands = segments.map(parseVoiceCommand); Object.assign(checks.at(-1)!, { text: reply.text, commands, recognisedCommandCount: commands.filter(Boolean).length, executedCommands: 0 }); write();
    assert.match(reply.text, /look at gary/i); assert.match(reply.text, /show my satchel/i);
    assert.deepEqual(commands, [{ kind: 'inspect', target: 'gary' }, { kind: 'inventory' }]);
    complete = true; write();
    console.log(`Transport PASS: ${speech.voiceAttempts} Marin attempt, ${seconds.toFixed(2)}s received PCM, one transcription, two recognised read-only commands, zero actions. Not an audible or physical-device test.`);
  } catch (error) {
    failure = error instanceof Error ? error.message : 'The bounded voice check stopped.';
    if (record && record.outcome === 'reserved') { record.outcome = 'unknown'; if (budget) budget.known = false; }
    if (budget) writeBudget();
    if (existsSync(`${output}.assets`)) write();
    throw error;
  } finally { closeSync(lock); rmSync(lockPath); rmSync(dir, { recursive: true, force: true }); }
}
if (process.env.LIVING_REAL_FLOW_VOICE === 'true') void main().catch(error => { console.error(error instanceof Error ? error.message : 'Bounded voice check failed.'); process.exitCode = 1; });
else console.log('NOT RUN: set LIVING_REAL_FLOW_VOICE=true only for the authorised isolated voice transport check.');
