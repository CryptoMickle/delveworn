/** Bounded post-release check of the two exact non-model commands. No persisted
 * user data, no speech/transcription service, and no creative provider request. */
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { restoreSave, resolve } from '../../app/living-dungeon/journey/engine';

async function main() {
  if (process.env.LIVING_PUBLIC_BASE !== 'https://delveworn.app') throw new Error('Use the explicitly authorized production site.');
  const base = process.env.LIVING_PUBLIC_BASE;
  const results = [];
  for (const text of ['Wait one turn', 'Sheathe my sword']) {
    const save = newCampaignSave();
    save.runId = `synthetic-non-model-check-${crypto.randomUUID()}`;
    const world = restoreSave(save)!;
    const began = performance.now();
    const response = await fetch(`${base}/api/living-dungeon/journey`, {
      method: 'POST', headers: { origin: base, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(21000),
      body: JSON.stringify({ save, text, requestId: crypto.randomUUID(), sequenceContinuation: false }),
    });
    const body = await response.json();
    const attempts = response.headers.get('X-Journey-Provider-Attempts');
    if (!response.ok || body.source !== 'rules' || !body.proposal || attempts !== '0') throw new Error(`Non-model check failed: ${response.status}, ${body.source}, attempts=${attempts}`);
    const resolved = resolve(world, body.proposal, 0);
    if (!resolved.success || resolved.world.turn !== 1 || save.entries.length !== 0 || body.runId !== save.runId || body.revision !== 0) throw new Error('Invalid or unbound rules response.');
    results.push({ command: text, source: body.source, providerAttempts: 0, requestMilliseconds: Math.round(performance.now() - began), serverTiming: response.headers.get('Server-Timing'), resolvedTurn: resolved.world.turn, savedEntries: save.entries.length });
  }
  console.log(JSON.stringify({ results, productionSavesAccessed: false, paidProviderCalls: 0 }, null, 2));
}
void main();
