/** Four bounded interpretation checks. Never run without explicit opt-in.
 * These are synthetic situations, not a blind player or human enjoyment test.
 * The archive follow-up continues the actual prior AI result; the other starts
 * are independent controlled checkpoints, stated in each evidence record.
 */
import assert from 'node:assert/strict';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkProposal, resolve, restoreSave, type Proposal, type Save } from '../../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD, CAMPAIGN_PLAN, campaignReadProposal } from '../../app/living-dungeon/journey/campaign-rules';
import { stageRoomTurn } from '../../app/living-dungeon/journey/interaction-staging';
import { planIntegratedSave, type PlanCheckpoint } from '../fixtures/plan-integrated';

const MAX_REQUESTS = 4, MAX_PROVIDERS = 8;
function checkpoint(name: PlanCheckpoint): Save {
  return { ...newCampaignSave(), runId: `campaign-live-${name}-${randomUUID()}`, entries: structuredClone(planIntegratedSave(name).entries) };
}
function main() {
  const base = process.env.LIVING_LIVE_BASE, output = process.env.LIVING_LIVE_OUTPUT, cli = process.env.LIVING_VERCEL_CLI;
  if (process.env.LIVING_REAL_CAMPAIGN !== 'true' || !base || !output || !cli) throw Error('Explicit LIVING_REAL_CAMPAIGN=true, isolated candidate URL, new output and CLI are required. No request was sent.');
  const url = new URL(base);
  assert.ok(url.protocol === 'https:' && url.hostname.endsWith('.vercel.app') && url.hostname !== 'delveworn.vercel.app' && !url.username && !url.password && !url.search && !url.hash && ['/', ''].includes(url.pathname), 'Use the explicitly authorized isolated Vercel candidate URL.');
  assert.ok(existsSync(cli), 'The configured Vercel CLI Node entry must exist.');
  if (existsSync(output)) throw Error('Evidence output already exists. Do not repeat or overwrite a paid run.');
  const resumePath = process.env.LIVING_CAMPAIGN_REMAINING_FROM;
  let prior: { path: string; sha256: string; requests: number; providers: number; creativeOpening: 'clarification-captured' } | null = null;
  if (resumePath) {
    const raw = readFileSync(resumePath, 'utf8'), evidence = JSON.parse(raw);
    assert.equal(evidence.startedRequests, 1); assert.equal(evidence.providerCountKnown, true);
    assert.equal(evidence.providers, 1); assert.equal(evidence.observedProviders, 1); assert.equal(evidence.tts, 0);
    assert.equal(evidence.complete, false); assert.equal(evidence.records?.length, 1);
    assert.equal(evidence.records[0].id, 'creative-opening'); assert.equal(evidence.records[0].providers, 1);
    assert.equal(evidence.records[0].reply?.source, 'ai'); assert.equal(evidence.records[0].reply?.proposal?.status, 'clarify');
    assert.equal(evidence.final?.campaignVersion, 1); assert.equal(evidence.final?.entries?.length, 0);
    prior = { path: resumePath, sha256: createHash('sha256').update(raw).digest('hex'), requests: 1, providers: 1, creativeOpening: 'clarification-captured' };
  }
  let save = newCampaignSave(), providers = prior?.providers ?? 0, startedRequests = prior?.requests ?? 0, providerCountKnown = true, complete = false;
  let failure: string | null = null, failureKind: string | null = null, firstWrite = true;
  const records: Record<string, unknown>[] = [], dir = mkdtempSync(join(tmpdir(), 'campaign-live-'));
  const write = () => {
    writeFileSync(output, JSON.stringify({ base, method: 'Isolated synthetic interpretation checks; archive follow-up continues its actual source read.', scope: prior ? 'Three remaining independent checks; the first creative idea stays a captured clarification, not a pass.' : 'All four bounded checks', priorEvidence: prior, requestsThisRun: startedRequests - (prior?.requests ?? 0), providersThisRun: providers - (prior?.providers ?? 0), limits: { requests: MAX_REQUESTS, providers: MAX_PROVIDERS, tts: 0 }, startedRequests, providers: providerCountKnown ? providers : null, observedProviders: providers, providerCountKnown, tts: 0, complete, failure, failureKind: failure ? failureKind : null, records, final: save }, null, 2), { flag: firstWrite ? 'wx' : 'w' });
    firstWrite = false;
  };
  const ask = (id: string, provenance: string, text: string) => {
    assert.ok(providerCountKnown && startedRequests < MAX_REQUESTS && providers + 2 <= MAX_PROVIDERS, 'Stop before a request can exceed the bounded allowance.');
    const beforeSave = structuredClone(save), before = restoreSave(beforeSave)!;
    assert.equal(before.campaign?.version, 1);
    failureKind = 'interpretation-contract';
    const requestId = randomUUID(), payload = join(dir, 'body.json'), headers = join(dir, 'headers.txt');
    const record: Record<string, unknown> = { id, provenance, request: { save: beforeSave, text, requestId }, outcome: 'started' };
    records.push(record); writeFileSync(payload, JSON.stringify(record.request)); startedRequests++; write();
    const started = Date.now(); let raw: string;
    try {
      raw = execFileSync(process.execPath, [cli, 'curl', '/api/living-dungeon/journey', '--deployment', base, '--scope', 'crypto-mickle', '--', '--silent', '--show-error', '--max-time', '50', '--request', 'POST', '--header', `Origin: ${url.origin}`, '--header', 'Content-Type: application/json', '--data-binary', `@${payload}`, '--dump-header', headers], { encoding: 'utf8', timeout: 60_000, maxBuffer: 2_000_000, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch {
      failureKind = 'provider-usage-unknown'; providerCountKnown = false;
      Object.assign(record, { outcome: 'transport-unknown', ms: Date.now() - started }); write();
      throw Error('Transport ended without a confirmed response. Provider usage is unknown; stop without retrying.');
    }
    let headerText: string;
    try { headerText = readFileSync(headers, 'utf8'); }
    catch {
      failureKind = 'provider-usage-unknown'; providerCountKnown = false;
      Object.assign(record, { outcome: 'usage-unknown', ms: Date.now() - started, rawResponse: raw }); write();
      throw Error('Timing headers are missing. Stop without another paid request.');
    }
    const status = Number([...headerText.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
    const timing = [...headerText.matchAll(/^server-timing:\s*(.+)$/gim)].map(match => match[1].trim()).join(', ');
    const count = (timing.match(/provider_\d+;/g) ?? []).length;
    Object.assign(record, { status, timing, ms: Date.now() - started, rawResponse: raw });
    if (count < 1 || count > 2) {
      failureKind = 'provider-usage-unknown'; providerCountKnown = false; record.outcome = 'usage-unknown'; record.providers = null; write();
      throw Error('Expected one or two provider timing entries. Usage is ambiguous; stop without retrying.');
    }
    providers += count; record.providers = count; record.outcome = 'received'; write();
    const reply = JSON.parse(raw); record.reply = reply; delete record.rawResponse; write();
    assert.equal(status, 200); assert.equal(reply.source, 'ai'); assert.equal(reply.requestId, requestId);
    assert.equal(reply.runId, before.runId); assert.equal(reply.revision, before.turn);
    assert.equal(reply.proposal?.status, 'ready', 'The reply needs clarification or declined the idea. Preserve it; do not spend another request to force this case through.');
    const proposal = reply.proposal as Proposal, checked = checkProposal(before, proposal);
    record.validation = checked; write(); assert.ok(checked.ok, checked.reason);
    const roll = randomInt(100), result = resolve(before, proposal, roll), stage = stageRoomTurn(before, proposal, result);
    save = { ...save, entries: [...save.entries, { proposal, roll, scene: stage.positions }] };
    Object.assign(record, { outcome: 'resolved', roll, afterSave: save, execution: { success: result.success, changes: result.changes, turnBefore: before.turn, turnAfter: result.world.turn, knowledge: result.world.campaign!.knowledge, events: result.world.campaign!.events, won: result.world.won, miloHome: result.world.miloHome ?? null, thudHome: result.world.thudHome ?? null, beats: stage.beats.map((beat, index) => ({ index, kind: beat.kind, target: beat.target, name: beat.name, text: beat.text })) } });
    write();
    if (!result.success) {
      failureKind = result.segments?.some(segment => !segment.result.success) ?? true ? 'in-game-risk' : 'execution-interruption';
      record.outcome = failureKind; write();
      throw Error('The real random outcome interrupted this attempt. Completed effects and its roll are kept. Stop without a paid retry or reroll.');
    }
    failureKind = 'execution-evidence';
    const after = restoreSave(save)!; assert.ok(after); assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))), after);
    console.log(`${id}: ${count} provider attempts, ${record.ms}ms, actual roll ${roll}.`);
    return { proposal, before, after, result, record };
  };
  try {
    write();
    if (!prior) {
      const opening = ask('creative-opening', 'Fresh independent campaign start. No expected effect sequence or favourable roll is supplied.', 'I roll the loose planks inside my old cloak into a long padded lever, wedge the bundle under Milo’s chain and use the table edge as a fulcrum. I want to pull the fastening free without swinging my sword at anyone.');
      assert.ok(opening.proposal.effects.some(effect => !['reflect', 'remember', 'forget', 'read'].includes(effect.kind)), 'A physical request must not silently become advice or memory only.');
      opening.record.verified = { canonicalPhysicalAttempt: true, actualSuccess: opening.result.success }; write();
    }

    save = checkpoint('archive-closed');
    assert.equal(restoreSave(save)!.campaign!.knowledge.some(fact => fact.fact === 'thud-record'), false);
    const source = ask('dated-source', 'Independent controlled Archive checkpoint replayed from a new campaign. The source is physically present and unread.', 'Read the dated custody record in front of me and keep what it actually says in my journal.');
    assert.equal(source.proposal.effects.length, 1); assert.equal(source.proposal.effects[0].kind, 'read'); assert.equal(source.proposal.effects[0].target, CAMPAIGN_RECORD);
    assert.equal(source.after.turn, source.before.turn); assert.deepEqual(source.after.things, source.before.things); assert.deepEqual(source.after.reports, source.before.reports);
    assert.equal(source.after.campaign!.knowledge.filter(fact => fact.fact === 'thud-record').length, 1);
    source.record.verified = { actualSourceRead: true, noTurn: true, noPhysicalChange: true }; write();

    const followup = ask('milos-account', 'Continues the actual preceding AI source-read save. Milo’s earlier local account is already recorded; no player obligation was accepted.', 'Milo, you said you promised Thud a way out. I am hearing you out, not taking on that promise. What did you actually see when you last saw him, and what do we still not know about how he is doing now?');
    assert.deepEqual(followup.after.living?.debts, followup.before.living?.debts, 'Hearing Milo must not create a player obligation.');
    assert.deepEqual(followup.after.things.find(thing => thing.id === 'thud'), followup.before.things.find(thing => thing.id === 'thud'));
    assert.deepEqual(followup.after.thudHome, followup.before.thudHome);
    followup.record.verified = { noNewPlayerDebt: true, noRemoteThudChange: true, semanticGroundingNeedsResponseReview: true }; write();

    save = checkpoint('lift-ready');
    const lift = restoreSave(save)!, read = campaignReadProposal(lift, CAMPAIGN_PLAN)!; assert.ok(read);
    // A canonical, free source read establishes the stated setup; it is not a paid AI result.
    const readResult = resolve(lift, read, 0); assert.equal(readResult.success, true); assert.equal(readResult.world.turn, lift.turn);
    save = { ...save, entries: [...save.entries, { proposal: read, roll: 0 }] };
    const choice = ask('informed-short-ending', 'Independent lift-ready campaign checkpoint plus a labelled free canonical source read. Not a claim that prior AI requests reached the lift.', 'The route plan says the manifold only opens exits. I do not want to go deeper right now. Take Milo and me up in this working lift; leave the Heart controls alone.');
    assert.equal(choice.after.won, true, 'An informed choice to use the working lift must be a complete ending.');
    for (const id of ['heart-manifold', 'heart-governor']) assert.deepEqual(choice.after.things.find(thing => thing.id === id), choice.before.things.find(thing => thing.id === id));
    assert.deepEqual(choice.after.thudHome, choice.before.thudHome, 'Leaving with Milo does not teleport Thud.');
    choice.record.verified = { validShortEnding: true, heartControlsUnchanged: true, thudNotTeleported: true }; complete = true; failureKind = null; write();
    console.log(`Completed ${startedRequests - (prior?.requests ?? 0)} checks in this run; cumulative ${startedRequests} primary requests, ${providers} provider attempts and 0 TTS. ${prior ? 'The first creative idea remains a captured clarification, not a pass. ' : ''}Actual replies and random outcomes are recorded; semantic prose still needs review.`);
  } catch (error) {
    failure = error instanceof Error ? error.message : 'The bounded check stopped.'; write(); throw error;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
try { main(); } catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
