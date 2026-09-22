// One explicit, isolated speech request; no expedition, microphone or player data.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const target = new URL(process.argv[2] || 'http://127.0.0.1:3100');
if (!['https:', 'http:'].includes(target.protocol) || target.username || target.password) throw new Error('Provide a site URL without credentials.');
const endpoint = new URL('/api/living-dungeon/speak', target);
const start = performance.now();
const response = await fetch(endpoint, {
  method: 'POST', signal: AbortSignal.timeout(30000),
  headers: { origin: target.origin, 'content-type': 'application/json' },
  body: JSON.stringify({ text: 'Hello. I am Tilly. Tell me what you would like to try, and we will work it out together.', voice: 'marin' }),
});
if (!response.ok) {
  let code = 'unknown'; try { code = (await response.json()).code ?? code; } catch {}
  throw new Error(`Tilly voice API: HTTP ${response.status}, code ${code}.`);
}
if (response.headers.get('content-type') !== 'audio/mpeg') throw new Error('The voice API did not return MP3 audio.');
const reader = response.body.getReader();
const chunks = []; let bytes = 0;
try {
  while (true) {
    const next = await reader.read(); if (next.done) break;
    bytes += next.value.byteLength;
    if (bytes > 1_000_000) throw new Error('The voice sample was too large.');
    chunks.push(next.value);
  }
} finally { await reader.cancel(); }
if (!bytes) throw new Error('The voice sample was empty.');
const output = resolve('../audit/living-dungeon-2026-09-22/tilly-voice');
await mkdir(output, { recursive: true });
const scope = target.hostname === '127.0.0.1' || target.hostname === 'localhost' ? 'local' : 'deployed';
await writeFile(resolve(output, `tilly-api-${scope}.mp3`), Buffer.concat(chunks));
const evidence = { origin: target.origin, status: response.status, type: response.headers.get('content-type'), bytes, elapsedMs: Math.round(performance.now() - start), playerDataSent: false };
await writeFile(resolve(output, `api-${scope}.json`), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify(evidence));
