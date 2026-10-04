/** Four explicitly authorised, bounded interpretation checks, never an enjoyment
 * test. Two actual AI continuations per branch; the Archive branch starts from
 * a separately identified synthetic checkpoint, not the Gary branch's result.
 */
import assert from 'node:assert/strict';
import { randomInt, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkProposal, resolve, restoreSave, travelProposal, validProposal, type Proposal, type Save } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD, campaignReadProposal } from '../../app/living-dungeon/journey/campaign-rules';
import { emptyConversation, type ConversationContext } from '../../app/living-dungeon/journey/conversation';
import { stageRoomTurn } from '../../app/living-dungeon/journey/interaction-staging';
import { committedOutcomeLines } from '../../app/living-dungeon/journey/outcome-lines';
import { visibleOutcome } from '../../app/living-dungeon/journey/outcome-summary';
import { spokenOutcome } from '../../app/living-dungeon/journey/voice-copy';
import { planIntegratedSave } from '../fixtures/plan-integrated';

const MAX_REQUESTS = 4, MAX_PROVIDERS = 8;
const prompts = [
  'Gary, I am here to inspect prisoner welfare. That shackle looks dangerously tight. Unlock it so I can examine Milo’s ankle. I keep a stern face and pretend this is routine.',
  'Keep your key, Gary. Unlock Milo yourself and keep hold of it. I only need his ankle free for the inspection, not your key.',
  'Miss Morgue, record that we repaired Kevin’s ramp and returned every borrowed tool. We are trying to find Thud and get him out alive. Send that message ahead and let us through, please.',
  'Then witness this: I give Milo my wrapped cheese so he has food, and I promise not to harm anyone in your archive. Miss Morgue, will you let us pass on that promise?',
];
function main() {
  const base = process.env.LIVING_LIVE_BASE, output = process.env.LIVING_LIVE_OUTPUT, cli = process.env.LIVING_VERCEL_CLI;
  if (process.env.LIVING_REAL_PLAYER_FIXES !== 'true' || !base || !output || !cli) throw Error('Explicit LIVING_REAL_PLAYER_FIXES=true, isolated candidate URL, new output and CLI are required. No request was sent.');
  const url = new URL(base);
  assert.ok(url.protocol === 'https:' && url.hostname.endsWith('.vercel.app') && url.hostname !== 'delveworn.vercel.app' && !url.username && !url.password && !url.search && !url.hash && ['/', ''].includes(url.pathname), 'Use the explicitly authorised isolated Vercel candidate URL.');
  assert.ok(existsSync(cli), 'The configured Vercel CLI Node entry must exist.');
  assert.ok(!existsSync(output), 'Evidence already exists. Do not overwrite or repeat a paid run.');
  let save: Save = newCampaignSave();
  let conversation: ConversationContext = emptyConversation();
  save.runId = `player-fixes-gary-${randomUUID()}`;
  let providers = 0, startedRequests = 0, providerCountKnown = true, complete = false, firstWrite = true;
  let failure: string | null = null;
  const records: Record<string, unknown>[] = [], branches: Record<string, unknown> = { gary: { provenance: 'Fresh independent synthetic campaign, turn zero.', initialSave: structuredClone(save) } };
  const dir = mkdtempSync(join(tmpdir(), 'player-fixes-live-'));
  const write = () => {
    writeFileSync(output, JSON.stringify({ base, method: 'Four exact prompts from the simulated player trial. Gary and Witness are independent synthetic branches; each second request continues its first actual result and unresolved conversation.', limits: { requests: MAX_REQUESTS, providers: MAX_PROVIDERS, tts: 0 }, startedRequests, reservedProviderCeiling: startedRequests * 2, providers: providerCountKnown ? providers : null, observedProviders: providers, providerCountKnown, tts: 0, complete, failure, semanticReview: 'Not scored automatically. Clarifications, refusals and random failures remain observations, not forced successes.', branches, records, final: save }, null, 2), { flag: firstWrite ? 'wx' : 'w' });
    firstWrite = false;
  };
  const ask = (id: string, provenance: string, text: string) => {
    assert.ok(providerCountKnown && startedRequests < MAX_REQUESTS && providers + 2 <= MAX_PROVIDERS, 'Stop before another request could exceed the allowance.');
    const beforeSave = structuredClone(save), before = restoreSave(beforeSave)!;
    assert.ok(before); assert.equal(before.campaign?.version, 1);
    const requestId = randomUUID(), payload = join(dir, `body-${startedRequests}.json`), headers = join(dir, `headers-${startedRequests}.txt`);
    const record: Record<string, unknown> = { id, provenance, request: { save: beforeSave, conversation: structuredClone(conversation), text, requestId }, outcome: 'started' };
    records.push(record); writeFileSync(payload, JSON.stringify(record.request)); startedRequests++; write();
    const started = Date.now(); let raw: string;
    try {
      raw = execFileSync(process.execPath, [cli, 'curl', '/api/living-dungeon/journey', '--deployment', base, '--scope', 'crypto-mickle', '--', '--silent', '--show-error', '--max-time', '50', '--request', 'POST', '--header', `Origin: ${url.origin}`, '--header', 'Content-Type: application/json', '--data-binary', `@${payload}`, '--dump-header', headers], { encoding: 'utf8', timeout: 60_000, maxBuffer: 2_000_000, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch {
      providerCountKnown = false;
      Object.assign(record, { outcome: 'transport-unknown', ms: Date.now() - started }); write();
      throw Error('Transport ended without a confirmed response. Provider usage is unknown; stop without retrying.');
    }
    let headerText: string;
    try { headerText = readFileSync(headers, 'utf8'); }
    catch {
      providerCountKnown = false;
      Object.assign(record, { outcome: 'usage-unknown', ms: Date.now() - started, rawResponse: raw }); write();
      throw Error('Timing headers are missing. Stop without another paid request.');
    }
    const status = Number([...headerText.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
    const timing = [...headerText.matchAll(/^server-timing:\s*(.+)$/gim)].map(match => match[1].trim()).join(', ');
    const count = (timing.match(/provider_\d+;/g) ?? []).length;
    Object.assign(record, { status, timing, ms: Date.now() - started, rawResponse: raw });
    if (count < 1 || count > 2) {
      providerCountKnown = false; record.outcome = 'usage-unknown'; record.providers = null; write();
      throw Error('Expected one or two provider timing entries. Usage is ambiguous; stop without retrying.');
    }
    providers += count; record.providers = count; record.outcome = 'received'; write();
    const reply = JSON.parse(raw); record.reply = reply; write();
    assert.equal(status, 200); assert.equal(reply.requestId, requestId);
    assert.equal(reply.runId, before.runId); assert.equal(reply.revision, before.turn);
    if (reply.source !== 'ai' || !reply.proposal) {
      record.outcome = 'unavailable'; record.afterSave = structuredClone(save); write(); return;
    }
    assert.ok(validProposal(reply.proposal), 'Malformed AI proposal: keep the response and stop without retry.');
    const proposal = reply.proposal as Proposal, checked = checkProposal(before, proposal);
    record.validation = checked; write();
    if (!checked.ok) {
      record.outcome = proposal.status === 'clarify' ? 'clarification' : 'invalid-proposal';
      conversation = { selected: conversation.selected, turns: [...conversation.turns, { attempt: text, question: proposal.reason || proposal.understanding, selected: conversation.selected }].slice(-4) };
      Object.assign(record, { afterSave: structuredClone(save), conversationAfter: conversation }); write();
      console.log(`${id}: ${record.outcome}, ${count} provider attempts, ${record.ms}ms. Nothing executed.`);
      return;
    }
    const roll = randomInt(100); record.roll = roll; record.outcome = 'resolving'; write();
    const result = resolve(before, proposal, roll), stage = stageRoomTurn(before, proposal, result);
    save = { ...save, entries: [...save.entries, { proposal, roll, scene: stage.positions }] };
    conversation = { selected: conversation.selected, turns: [] };
    const lines = committedOutcomeLines(before, proposal, result);
    Object.assign(record, { outcome: result.success ? 'resolved' : 'in-game-failure', afterSave: structuredClone(save), execution: result, display: { committedOutcomeLines: lines, visibleOutcome: visibleOutcome(result.world, lines), spokenOutcome: spokenOutcome(lines, result.world) }, stage: { positions: stage.positions, beats: stage.beats.map((beat, index) => ({ index, kind: beat.kind, target: beat.target, name: beat.name, text: beat.text })) } });
    write();
    const replay = restoreSave(JSON.parse(JSON.stringify(save)));
    assert.ok(replay); assert.deepEqual(replay, { ...result.world, actors: stage.positions });
    record.replayVerified = true; write();
    console.log(`${id}: ${record.outcome}, ${count} provider attempts, ${record.ms}ms, actual roll ${roll}.`);
  };
  const canonicalStep = (proposal: Proposal) => {
    const before = restoreSave(save)!; assert.ok(before);
    const checked = checkProposal(before, proposal); assert.ok(checked.ok, checked.reason);
    const result = resolve(before, proposal, 0); assert.ok(result.success);
    const stage = stageRoomTurn(before, proposal, result);
    save = { ...save, entries: [...save.entries, { proposal, roll: 0, scene: stage.positions }] };
    assert.deepEqual(restoreSave(save), { ...result.world, actors: stage.positions });
  };
  try {
    write();
    ask('inspector-bluff', 'Fresh turn-zero campaign. No expected effect or favourable roll is supplied.', prompts[0]);
    ask('keep-the-key', 'Continues the actual preceding Gary result or unresolved clarification. Not a reset or reroll.', prompts[1]);
    branches.gary = { ...(branches.gary as Record<string, unknown>), finalSave: structuredClone(save) }; write();

    save = { ...newCampaignSave(), runId: `player-fixes-witness-${randomUUID()}`, entries: structuredClone(planIntegratedSave('stores-repaired').entries) };
    conversation = { selected: CAMPAIGN_RECORD, turns: [] };
    canonicalStep(travelProposal(restoreSave(save)!, 2));
    const archiveBeforeRead = restoreSave(save)!;
    assert.equal(archiveBeforeRead.things.find(thing => thing.id === 'conduit')!.tags.includes('open'), true);
    assert.equal(archiveBeforeRead.things.find(thing => thing.id === 'archive-door')!.tags.includes('open'), false);
    assert.equal(archiveBeforeRead.things.find(thing => thing.id === 'cheese')!.place, 'player');
    canonicalStep(campaignReadProposal(archiveBeforeRead, CAMPAIGN_RECORD)!);
    branches.witness = { provenance: 'Independent synthetic campaign: controlled real actions repair Kevin’s ramp, return his loan and accept a hammer gift; canonical travel reaches Archive with conduit open. A free canonical source read matches the earlier trial’s inspected record. Earlier controlled rolls are zero; new paid results use real random rolls.', initialSave: structuredClone(save) }; write();
    ask('past-repair-testimony', 'Independent controlled Archive branch described in branches.witness. Miss Morgue did not witness the repairs elsewhere.', prompts[2]);
    ask('food-and-no-harm', 'Continues the actual preceding Witness result or unresolved clarification, with its changed gate/permission state retained.', prompts[3]);
    branches.witness = { ...(branches.witness as Record<string, unknown>), finalSave: structuredClone(save) };
    complete = true; write();
    console.log(`CAPTURED: ${startedRequests} primary requests, ${providers} provider attempts, zero TTS. Review actual dialogue and outcomes; completion is not a semantic pass.`);
  } catch (error) {
    failure = error instanceof Error ? error.message : 'The bounded check stopped.'; write(); throw error;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
try { main(); } catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
