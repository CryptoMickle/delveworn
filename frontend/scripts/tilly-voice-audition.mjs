// Run explicitly to generate a bounded set of non-player voice samples.
import { createRequire } from 'node:module';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
require('@next/env').loadEnvConfig(process.cwd(), false, { info() {}, error() {} });
const key = process.env.OPENAI_VOICE_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
if (!key || !key.startsWith('sk-')) throw new Error('No usable project API key is configured.');
const output = resolve('../audit/living-dungeon-2026-09-22/tilly-voice');
await mkdir(output, { recursive: true });
const style = 'Speak as Tilly, an adult female fairy companion in a quiet fantasy adventure. Warm, gentle, clear and reassuring, with a small hint of playful wit. Natural conversational delivery at an unhurried but responsive pace. Light rather than shrill. Avoid breathiness, exaggerated acting, whispering, childlike delivery and artificial giggles. Keep volume and tone even. Use short natural pauses. Speak directly to one companion.';
const english = 'Easy now. Gary is watching the gate. Try ringing the bell while I keep an eye on him. That might give you an opening to reach Milo. Shall we try?';
const norwegian = 'Rolig nå. Gary passer på porten. Prøv å ringe med bjella, så holder jeg øye med ham. Det kan gi deg en åpning til å nå Milo. Skal vi prøve?';
const requests = [
  { voice: 'marin', language: 'en', input: english },
  { voice: 'coral', language: 'en', input: english },
  { voice: 'shimmer', language: 'en', input: english },
  { voice: 'marin', language: 'no', input: norwegian },
];
const results = [];
if (process.argv.includes('--resume')) {
  try {
    const previous = JSON.parse(await readFile(resolve(output, 'samples.json'), 'utf8'));
    if (previous.instructions === style && Array.isArray(previous.samples)) {
      for (const sample of previous.samples) {
        const expected = requests.find(item => item.voice === sample.voice && item.language === sample.language && item.input === sample.input);
        if (expected && sample.model === 'gpt-4o-mini-tts' && sample.file === `tilly-${expected.voice}-${expected.language}.mp3` && (await stat(resolve(output, sample.file))).size === sample.bytes) results.push(sample);
      }
    }
  } catch { /* Missing samples are generated below. */ }
}
// Sequential samples let us measure each request independently.
for (const sample of requests) {
  if (results.some(done => done.voice === sample.voice && done.language === sample.language)) continue;
  const start = performance.now();
  const response = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST', signal: AbortSignal.timeout(45000),
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: sample.voice, input: sample.input, instructions: style + (sample.language === 'no' ? ' Speak natural Norwegian Bokmål, with clear Norwegian pronunciation.' : ' Speak in English.'), response_format: 'mp3', speed: 1 }),
  });
  if (!response.ok) {
    let code = 'unknown'; try { code = (await response.json()).error?.code ?? 'unknown'; } catch {}
    throw new Error(`Speech request failed: HTTP ${response.status}, code ${code}.`);
  }
  const reader = response.body.getReader();
  const chunks = []; let bytes = 0, firstAudioMs = null;
  while (true) { const next = await reader.read(); if (next.done) break; firstAudioMs ??= Math.round(performance.now() - start); chunks.push(next.value); bytes += next.value.length; if (bytes > 3_000_000) { await reader.cancel(); throw new Error('Sample exceeds size limit.'); } }
  const elapsedMs = Math.round(performance.now() - start);
  const name = `tilly-${sample.voice}-${sample.language}.mp3`;
  await writeFile(resolve(output, name), Buffer.concat(chunks));
  const result = { ...sample, model: 'gpt-4o-mini-tts', file: name, bytes, firstAudioMs, elapsedMs };
  results.push(result); console.log(JSON.stringify({ voice: result.voice, language: result.language, bytes, firstAudioMs, elapsedMs }));
  await writeFile(resolve(output, 'samples.json'), JSON.stringify({ instructions: style, samples: results }, null, 2));
}
