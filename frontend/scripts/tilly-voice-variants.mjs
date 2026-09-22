// Three short, non-player auditions. Does not change the live voice configuration.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
require('@next/env').loadEnvConfig(process.cwd(), false, { info() {}, error() {} });
const key = process.env.OPENAI_VOICE_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
if (!key || !key.startsWith('sk-')) throw new Error('No usable speech API key is configured.');

const output = resolve('../audit/living-dungeon-2026-09-22/tilly-voice/marin-variants');
await mkdir(output, { recursive: true });
// Same words as the original audition make delivery differences easier to compare.
const input = 'Easy now. Gary is watching the gate. Try ringing the bell while I keep an eye on him. That might give you an opening to reach Milo. Shall we try?';
const base = 'You are Tilly, an adult female fairy companion speaking privately to one trusted adventurer. Preserve Marin’s recognizable natural voice. Speak clear English. Read exactly the supplied words. Keep the delivery comfortable on a phone speaker, with even volume and short natural pauses. No additional words, laughter, sound effects or singing. Never sound childlike, squeaky, theatrical, robotic, whispery or like a customer-service announcer. Make a subtle character adjustment, not an exaggerated new voice.';
const variants = [
  {
    id: 'warm', label: 'Warm and reassuring', speed: 0.97,
    direction: 'Let your tone feel warm, softly rounded and reassuring, with an easy smile. Use a slightly lower, relaxed placement within your natural range. Speak as a close, capable friend. Gentle sentence endings, calm confidence and a conversational rhythm. Keep enough energy to remain alert and present, rather than sleepy or solemn.',
  },
  {
    id: 'playful', label: 'Warm with a mischievous smile', speed: 1,
    direction: 'Keep a warm, relaxed feminine tone, with a tiny mischievous smile and quick intelligence. You have spotted a clever opening and are sharing it with your friend. Give Gary a small knowing emphasis, make the suggestion feel inviting, and let Shall we try sound like a shared adventure. Use varied but restrained conversational intonation. Friendly and quietly witty, never smug or sarcastic. Prioritize warmth over cuteness.',
  },
  {
    id: 'fairy', label: 'Light and curious fairy', speed: 1,
    direction: 'Give the voice a little more lightness and luminous, clear resonance, with a gentle melodic lilt. Sound curious, observant and encouraging, as though a small fairy is hovering just beside her companion. Keep an adult woman’s natural register and grounded confidence. A touch of wonder, not a high-pitched cartoon, breathy fantasy whisper, exaggerated accent or sing-song delivery.',
  },
];
const results = [];
for (const variant of variants) {
  const instructions = `${base} ${variant.direction}`;
  const start = performance.now();
  const response = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST', signal: AbortSignal.timeout(45000),
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: 'marin', input, instructions, speed: variant.speed, response_format: 'mp3' }),
  });
  if (!response.ok) {
    let code = 'unknown'; try { code = (await response.json()).error?.code ?? code; } catch {}
    throw new Error(`Speech request failed: HTTP ${response.status}, code ${code}.`);
  }
  if (!response.headers.get('content-type')?.startsWith('audio/')) throw new Error('No audio returned.');
  const reader = response.body.getReader();
  const chunks = []; let bytes = 0, firstAudioMs = null;
  try {
    while (true) {
      const next = await reader.read(); if (next.done) break;
      firstAudioMs ??= Math.round(performance.now() - start);
      bytes += next.value.byteLength;
      if (bytes > 1_000_000) throw new Error('Sample exceeds size limit.');
      chunks.push(next.value);
    }
  } finally { await reader.cancel(); }
  if (!bytes) throw new Error('Empty audio.');
  const elapsedMs = Math.round(performance.now() - start);
  const file = `tilly-marin-${variant.id}.mp3`;
  await writeFile(resolve(output, file), Buffer.concat(chunks));
  results.push({ ...variant, model: 'gpt-4o-mini-tts', voice: 'marin', input, instructions, file, bytes, firstAudioMs, elapsedMs });
  await writeFile(resolve(output, 'samples.json'), JSON.stringify({ purpose: 'Subtle Marin character directions for Tilly; user auditions before changing live configuration.', samples: results }, null, 2));
  console.log(JSON.stringify({ variant: variant.id, bytes, firstAudioMs, elapsedMs }));
}
