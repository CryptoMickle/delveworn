/** Synthetic provider-envelope size capture. The only fetch implementation is
 * local; this cannot call a model or read a production save. */
import { handleJourney, journeyAiInternals } from '../../app/living-dungeon/journey/ai.server';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { effect, proposal } from '../fixtures/journey';

async function capture() {
  journeyAiInternals.clearCache();
  const save = newCampaignSave();
  let measurements: Record<string, number | string> | undefined;
  const response = await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey', {
    method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' },
    body: JSON.stringify({ save, text: 'Pick up the brass bell.', requestId: 'synthetic-latency-capture', sequenceContinuation: false }),
  }), {
    env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'synthetic-only' },
    authorize: async () => 'allowed',
    fetchImpl: async (_url, init) => {
      const request = JSON.parse(String(init?.body));
      measurements = {
        instructionsCharacters: request.instructions.length,
        inputCharacters: request.input[0].content[0].text.length,
        schemaCharacters: JSON.stringify(request.text.format.schema).length,
        envelopeCharacters: String(init?.body).length,
        model: request.model,
        outputLimit: request.max_output_tokens,
      };
      return Response.json({ status: 'completed', output_text: JSON.stringify(proposal([effect({ kind: 'move', target: 'bell', place: 'player' })])) });
    },
  });
  const body = await response.json();
  if (body.source !== 'ai' || !measurements) throw new Error('Synthetic capture did not reach its local provider.');
  console.log(JSON.stringify({ ...measurements, providerAttempts: Number(response.headers.get('X-Journey-Provider-Attempts')), paidProviderCalls: 0, savedEntries: save.entries.length }, null, 2));
}
void capture();
