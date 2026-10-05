/** At most two bounded actual provider checks, each from a separate synthetic checkpoint.
 * Controlled preparation is explicit; random outcomes are never rerolled. */
import assert from 'node:assert/strict';
import { randomInt, randomUUID, createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkProposal, resolve, restoreSave, type Proposal } from '../../app/living-dungeon/journey/engine';
import { discoveryJourney, discoverySceneSave } from '../fixtures/discovery';

const base = process.env.LIVING_DISCOVERY_BASE, output = process.env.LIVING_DISCOVERY_OUTPUT, cli = process.env.LIVING_VERCEL_CLI;
const confirmation = process.env.LIVING_DISCOVERY_CONFIRMATION === 'true';
assert.equal(process.env.LIVING_REAL_DISCOVERY, 'true', 'Explicit opt-in is required; no request sent.');
assert.ok(base && output && cli);
const url = new URL(base);
assert.ok(url.protocol === 'https:' && url.hostname.endsWith('.vercel.app') && !url.search && !url.hash && !url.username && !url.password && url.pathname === '/');
assert.ok(existsSync(cli));
assert.ok(!existsSync(join(output, 'LIVE.json')), 'Never repeat or overwrite a paid run.');
mkdirSync(output, { recursive: true });
let priorBatch: {reservedRequests:number;reservedProviders:number;observedProviders:number;closed:boolean;records:{providerAttempts:unknown}[]} | undefined;
if (confirmation) {
  assert.ok(output.endsWith('/live-confirmation'), 'The one remaining confirmation has its own evidence directory.');
  priorBatch=JSON.parse(readFileSync(join(output,'../live/BUDGET.json'),'utf8'));
  assert.ok(priorBatch?.closed && priorBatch.reservedRequests===1 && priorBatch.reservedProviders===2 && priorBatch.observedProviders===1 && priorBatch.records.length===1 && priorBatch.records[0].providerAttempts===1, 'Confirmation is allowed only after the single counted first failure, within the original two-request/four-provider cap.');
  assert.ok(!JSON.parse(readFileSync(join(output,'../live/LIVE.json'),'utf8')).passed);
}
const oldLedger = readFileSync('../audit/living-dungeon-flow-2026-10-04/PAID_CHECK_BUDGET.json', 'utf8');
const recovery = JSON.parse(readFileSync('../audit/living-dungeon-credit-recovery-2026-10-05/BUDGET.json', 'utf8'));
const budget = { authorization: 'Current room expansion and standing authorization for limited actual AI tests in isolated synthetic journeys.', limits: { requests: confirmation ? 1 : 2, providers: confirmation ? 2 : 4, transcription: 0, speech: 0 }, originalDeliveryLimits:{requests:2,providers:4}, priorDeliveryBatch:priorBatch ? {requests:priorBatch.reservedRequests,reservedProviders:priorBatch.reservedProviders,observedProviders:priorBatch.observedProviders} : null, historicalLedgerSha256: createHash('sha256').update(oldLedger).digest('hex'), historicalKnown: false, historicalUnknownPreserved: recovery.historicalUnknownPreserved, priorConservativeUpper: recovery.cumulativeConservativeUpperAfterObservedBatch, reservedRequests: 0, reservedProviders: 0, observedProviders: 0, closed: false, records: [] as Record<string, unknown>[] };
const report = { base, method: confirmation ? 'One counted confirmation after the first format failure, within the original two-request cap; synthetic controlled preparation and an actual outcome sampled once.' : 'Two independent synthetic checkpoints prepared with checked controlled roll 0 actions; actual provider replies checked and actual local outcomes sampled once.', physicalIPhone: false, physicalMicrophone: false, audibleSpeech: false, humanEnjoyment: false, passed: false, records: [] as Record<string, unknown>[] };
const write = () => { writeFileSync(join(output, 'BUDGET.json'), JSON.stringify(budget, null, 2)+'\n'); writeFileSync(join(output, 'LIVE.json'), JSON.stringify(report, null, 2)+'\n'); };
write();
try {
  for (const name of (confirmation ? ['password'] : ['password', 'river']) as ('password'|'river')[]) {
    const run = discoveryJourney(discoverySceneSave(name === 'password' ? 'undercroft' : 'safari-ledge'));
    if (name === 'password') run.read('password-plaque'); else run.take('safari-boards');
    const save = { ...run.save(), runId: `synthetic-discovery-live-${name}-${randomUUID()}` }, before = restoreSave(save)!;
    const text = name === 'password' ? 'I say dawn to the chest’s speaking lock. Open it, but leave its contents here for now.' : 'Use the driftwood boards I carry to support my crossing of the crocodile river. Cross onto the dry bank, and keep any rope for later.';
    const body = { save, text, requestId: randomUUID(), sequenceContinuation: false };
    const bodyPath = join(output, `${name}-request.json`), headerPath = join(output, `${name}-headers.txt`);
    writeFileSync(bodyPath, JSON.stringify(body));
    const record: Record<string, unknown> = { id: name, startedAt: new Date().toISOString(), preparation: 'Separate controlled checkpoint, never user save data.', status: 'reserved', reservedProviderMaximum: 2, requestedText: text };
    budget.reservedRequests++; budget.reservedProviders += 2; assert.ok(budget.reservedRequests+(priorBatch?.reservedRequests ?? 0)<=2 && budget.reservedProviders+(priorBatch?.reservedProviders ?? 0)<=4); budget.records.push(record); report.records.push(record); write();
    const started = Date.now();
    const raw = execFileSync(process.execPath, [cli, 'curl', '/api/living-dungeon/journey', '--deployment', url.origin, '--scope', 'crypto-mickle', '--', '--silent', '--show-error', '--max-time', '50', '--request', 'POST', '--header', `Origin: ${url.origin}`, '--header', 'Content-Type: application/json', '--data-binary', `@${bodyPath}`, '--dump-header', headerPath], { encoding: 'utf8', timeout: 60_000, maxBuffer: 2_000_000, stdio: ['ignore','pipe','pipe'] });
    const headers = readFileSync(headerPath, 'utf8'), code = Number([...headers.matchAll(/^HTTP\/[^ ]+ (\d+)/gm)].at(-1)?.[1]);
    const count = Number([...headers.matchAll(/^x-journey-provider-attempts:\s*(\d+)/gim)].at(-1)?.[1]);
    record.totalMs = Date.now()-started; record.httpStatus = code; record.serverTiming = [...headers.matchAll(/^server-timing:\s*(.+)$/gim)].map(x=>x[1].trim()).join(', ');
    record.providerAttempts = Number.isInteger(count) && count>=0 && count<=2 ? count : null;
    record.status = 'received'; record.reply = JSON.parse(raw); write();
    assert.ok(record.providerAttempts !== null && count > 0, 'Unknown provider use stops this batch without retry.'); budget.observedProviders += count; write();
    const reply = record.reply as {source:string;proposal:Proposal}; assert.equal(code,200); assert.equal(reply.source,'ai'); assert.equal(reply.proposal.status,'ready');
    const checked=checkProposal(before,reply.proposal); record.checked=checked; write(); assert.ok(checked.ok, checked.reason);
    const operation=reply.proposal.effects.find(e=>e.kind==='operate'&&e.target===(name==='password'?'password-chest':'safari-river'));
    assert.ok(operation,'Actual requested operation must exist, not just spoken completion.');
    assert.equal(operation.name,name==='password'?'password':'cross');
    if(name==='password') assert.equal(operation.text.trim().toLowerCase(),'dawn'); else assert.deepEqual(operation.materials,['safari-boards']);
    const roll=randomInt(100), outcome=resolve(before,reply.proposal,roll); record.roll=roll; record.success=outcome.success; record.actualChanges=outcome.changes;
    const saved={...save,entries:[...save.entries,{proposal:reply.proposal,roll}]}; assert.deepEqual(restoreSave(saved),outcome.world);
    if(name==='password') {assert.ok(outcome.world.things.find(t=>t.id==='password-chest')?.tags.includes('open')); assert.ok(outcome.world.things.filter(t=>t.id.startsWith('undercroft-')&&t.id!=='undercroft-return'&&t.id!=='undercroft-torch').every(t=>t.room!== 'party'));}
    else assert.equal(outcome.world.discovery?.riverSide,outcome.success?'bank':'ledge');
    record.verified=true; write();
  }
  report.passed=true;
} catch(error) { (report as typeof report & {error?:string}).error=error instanceof Error?error.message:String(error); process.exitCode=1; }
finally {budget.closed=true;write();}
console.log(JSON.stringify({passed:report.passed, requests:budget.reservedRequests, observedProviders:budget.observedProviders, reservedProviderMaximum:budget.reservedProviders}));
