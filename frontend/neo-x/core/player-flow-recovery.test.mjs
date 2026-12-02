import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import solc from 'solc';
import { concat, decodeAbiParameters, decodeFunctionData, encodeAbiParameters, encodeEventTopics,
  encodeFunctionData, encodeFunctionResult, keccak256, parseAbiParameters, toHex } from 'viem';
import { entryPoint09Abi, getUserOperationHash, toUserOperation } from 'viem/account-abstraction';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { createPlayerFlow, SPONSORED_DATA, T4 } from './player-flow.mjs';
import { NexusAbi, NexusAccountFactoryAbi, NexusBootstrapAbi, K1MeeValidatorAbi, SmartSessionAbi } from './abis.mjs';

const sources = Object.fromEntries(['RoomRules.sol', 'RoomVerifierCore.sol', 'T4PlayerRoomVerifier.sol'].map(name =>
  [name, { content: fs.readFileSync(new URL(`../contracts/${name}`, import.meta.url), 'utf8') }]));
const compiled = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources,
  settings: { outputSelection: { '*': { '*': ['abi'] } } } })));
assert(!compiled.errors?.some(error => error.severity === 'error'), JSON.stringify(compiled.errors));
const verifierAbi = compiled.contracts['T4PlayerRoomVerifier.sol'].T4PlayerRoomVerifier.abi;
const contracts = Object.fromEntries(['Nexus', 'NexusAccountFactory', 'NexusBootstrap', 'K1MeeValidator',
  'SmartSession', 'UniActionPolicy', 'TimeFramePolicy', 'MandatoryPaymasterPolicy', 'RoomVerifier']
  .map((name, index) => [name, toHex(index + 1, { size: 20 })]));
const manifest = { chainId: T4.chainId, contracts, verifierAbi,
  runtimeHashes: Object.fromEntries(Object.keys(contracts).map(name => [name, keccak256('0x6000')])) };
const player = toHex(100, { size: 20 });
const sessionLane = BigInt(contracts.SmartSession);
const start = { hp: 100, maxHp: 100, monsterHp: 30, monsterDamage: 5, potions: 3, weapon: 0, armor: 0 };
const emptyResult = { hp: 0, monsterHp: 0, potions: 0, potionsUsed: 0, rng: 0, turns: 0, outcome: 0, gold: 0 };
const settledResult = { hp: 90, monsterHp: 0, potions: 3, potionsUsed: 0, rng: 123, turns: 3, outcome: 1, gold: 5 };
const hashOf = op => getUserOperationHash({ chainId: T4.chainId, entryPointAddress: T4.entryPoint,
  entryPointVersion: '0.9', userOperation: toUserOperation(op) });
const permission = session => keccak256(encodeFunctionData({ abi: SmartSessionAbi,
  functionName: 'getPermissionId', args: [session] }));

// Every external call is mocked. Mining and admission are independent, so the
// tests can model both transaction orderings without pretending to test an EVM.
function environment() {
  const signer = privateKeyToAccount(generatePrivateKey());
  const calls = [], signatures = [], sent = [], values = new Map(), listeners = new Map();
  const control = { plans: [], rejectSign: false, rejectWrite: null, nonceOverride: null,
    deposit: 10n ** 20n, hidden: new Set(), onReceipt: null };
  const chain = { time: 1800000000n, block: 63n, deployed: false, enabled: new Set(),
    nonces: new Map(), blocks: new Map(), evidence: new Map(),
    room: { initialized: false, settled: false, runId: 1n, roomId: 1, nonce: 0n, seed: 1,
      startHash: keccak256('0x11'), start, result: { ...emptyResult }, unlockedRoom: 0 } };
  const store = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => {
      if (control.rejectWrite?.(JSON.parse(value))) throw new Error('Quota exceeded');
      values.set(key, value);
    } };
  const provider = { on: (name, callback) => listeners.set(name, callback),
    removeListener: (name, callback) => { if (listeners.get(name) === callback) listeners.delete(name); },
    request: async ({ method, params }) => {
      calls.push({ transport: 'wallet', method, params });
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [signer.address];
      if (method === 'eth_chainId') return toHex(T4.chainId);
      if (method === 'personal_sign') {
        signatures.push(params);
        if (control.rejectSign) throw Object.assign(new Error('Rejected'), { code: 4001 });
        assert.equal(params[1], signer.address);
        return signer.signMessage({ message: { raw: params[0] } });
      }
      throw new Error(`Unexpected wallet request ${method}`);
    } };
  const abiByAddress = new Map(Object.entries({
    [contracts.Nexus]: NexusAbi, [contracts.NexusAccountFactory]: NexusAccountFactoryAbi,
    [contracts.NexusBootstrap]: NexusBootstrapAbi, [contracts.K1MeeValidator]: K1MeeValidatorAbi,
    [contracts.SmartSession]: SmartSessionAbi, [contracts.RoomVerifier]: verifierAbi, [T4.entryPoint]: entryPoint09Abi,
  }).map(([address, abi]) => [address.toLowerCase(), abi]));
  const nonce = (key, table = chain.nonces) => table.get(key.toString()) ?? key << 64n;
  const operationCalls = op => {
    const [mode, inner] = decodeFunctionData({ abi: NexusAbi, data: op.callData }).args;
    if (mode.startsWith('0x01')) return decodeAbiParameters(
      parseAbiParameters('(address target,uint256 value,bytes callData)[]'), inner)[0];
    return [{ target: inner.slice(0, 42), value: BigInt(`0x${inner.slice(42, 106)}`), callData: `0x${inner.slice(106)}` }];
  };
  function applyCall(call) {
    assert.equal(call.value, 0n, 'All calls, including cancellation, must transfer zero native value');
    const decoded = decodeFunctionData({ abi: abiByAddress.get(call.target.toLowerCase()), data: call.callData });
    if (decoded.functionName === 'register') chain.room.initialized = true;
    else if (decoded.functionName === 'enableSessions') chain.enabled.add(permission(decoded.args[0][0]));
    else if (decoded.functionName === 'removeSession') chain.enabled.delete(decoded.args[0]);
    else if (decoded.functionName === 'incrementNonce') {
      assert.equal(call.target.toLowerCase(), T4.entryPoint.toLowerCase());
      chain.nonces.set(decoded.args[0].toString(), nonce(decoded.args[0]) + 1n);
    } else if (decoded.functionName === 'submitRoom') {
      chain.room.settled = true; chain.room.nonce++;
      chain.room.result = { ...settledResult }; chain.room.unlockedRoom = 2;
    } else throw new Error(`Unexpected operation ${decoded.functionName}`);
  }
  function mine(op, { success = true } = {}) {
    const lane = op.nonce >> 64n;
    if (op.nonce !== nonce(lane)) throw new Error('AA25 invalid account nonce');
    // EntryPoint consumes the operation's own nonce during validation, before
    // execution can increment either this lane or a separate session lane.
    chain.nonces.set(lane.toString(), op.nonce + 1n);
    chain.deployed = true;
    if (success) operationCalls(op).forEach(applyCall);
    chain.block++;
    const hash = hashOf(op), transactionHash = keccak256(concat([hash, toHex(chain.block, { size: 32 })]));
    const event = entryPoint09Abi.find(item => item.type === 'event' && item.name === 'UserOperationEvent');
    const evidence = {
      receipt: { status: '0x1', to: T4.entryPoint, transactionHash, blockNumber: toHex(chain.block), logs: [{
        address: T4.entryPoint,
        topics: encodeEventTopics({ abi: [event], eventName: 'UserOperationEvent',
          args: { userOpHash: hash, sender: player, paymaster: T4.paymaster } }),
        data: encodeAbiParameters(event.inputs.filter(input => !input.indexed), [op.nonce, success, 1000n, 200n]),
      }] },
      transaction: { to: T4.entryPoint, hash: transactionHash,
        input: encodeFunctionData({ abi: entryPoint09Abi, functionName: 'handleOps', args: [[op], signer.address] }) },
    };
    chain.evidence.set(hash, evidence);
    chain.blocks.set(toHex(chain.block), new Map(chain.nonces));
    return evidence;
  }
  const request = async (method, params = [], bundler = false) => {
    const abi = method === 'eth_call' ? abiByAddress.get(params[0].to.toLowerCase()) : null;
    const decoded = abi ? decodeFunctionData({ abi, data: params[0].data }) : null;
    calls.push({ transport: 'rpc', method, params, functionName: decoded?.functionName, bundler });
    if (method === 'eth_chainId') return toHex(T4.chainId);
    if (method === 'eth_supportedEntryPoints') return [T4.entryPoint];
    if (method === 'eth_getCode') return params[0].toLowerCase() === player.toLowerCase() && !chain.deployed ? '0x' : '0x6000';
    if (method === 'eth_getBlockByNumber') return { timestamp: toHex(chain.time), baseFeePerGas: toHex(20_000_000_000n), number: toHex(chain.block) };
    if (method === 'eth_maxPriorityFeePerGas') return toHex(20_000_000_000n);
    if (method === 'eth_getBalance') return '0x0';
    if (method === 'eth_getUserOperationReceipt') {
      await control.onReceipt?.(params[0]);
      return control.hidden.has(params[0]) ? null : chain.evidence.has(params[0]) ? { receipt: chain.evidence.get(params[0]).receipt } : null;
    }
    if (method === 'eth_getTransactionReceipt' || method === 'eth_getTransactionByHash') {
      const evidence = [...chain.evidence.values()].find(item => item.receipt.transactionHash === params[0]);
      return evidence?.[method === 'eth_getTransactionReceipt' ? 'receipt' : 'transaction'] ?? null;
    }
    if (method === 'eth_call') {
      if (params[0].to.toLowerCase() === contracts.MandatoryPaymasterPolicy.toLowerCase()) {
        const sessionGetter = keccak256(toHex('SMART_SESSION()')).slice(0, 10);
        return encodeAbiParameters(parseAbiParameters('address'),
          [params[0].data === sessionGetter ? contracts.SmartSession : T4.paymaster]);
      }
      const { functionName: fn, args = [] } = decoded;
      let result;
      if (fn === 'entryPoint') result = T4.entryPoint;
      else if (fn === 'ACCOUNT_IMPLEMENTATION') result = contracts.Nexus;
      else if (fn === 'computeAccountAddress') result = player;
      else if (fn === 'smartAccountOwners') result = signer.address;
      else if (fn === 'getRoom') result = chain.room;
      else if (fn === 'getPermissionId') result = permission(args[0]);
      else if (fn === 'isPermissionEnabled') result = chain.enabled.has(args[0]);
      else if (fn === 'areUserOpPoliciesEnabled' || fn === 'areActionsEnabled') result = true;
      else if (fn === 'getNonce') {
        const block = params[1];
        result = control.nonceOverride?.(args[1], block) ?? nonce(args[1], chain.blocks.get(block) ?? chain.nonces);
      } else if (fn === 'balanceOf') result = args[0].toLowerCase() === T4.paymaster.toLowerCase() ? control.deposit : 0n;
      else if (fn === 'getUserOpHash') result = hashOf(args[0]);
      else if (fn === 'handleOps') return '0x';
      else if (fn === 'preview') result = settledResult;
      else throw new Error(`Unhandled read ${fn}`);
      return encodeFunctionResult({ abi, functionName: fn, result });
    }
    if (method === 'eth_sendUserOperation') {
      const op = { ...params[0], nonce: BigInt(params[0].nonce), preVerificationGas: BigInt(params[0].preVerificationGas) };
      sent.push(op);
      assert.equal(op.paymasterAndData, SPONSORED_DATA);
      assert.equal(params[1], T4.entryPoint);
      const plan = control.plans.shift() ?? {};
      await plan.beforeAdmission?.(op);
      if (plan.reject) throw new Error('Bundler rejects before admission');
      if (plan.hide) control.hidden.add(hashOf(op));
      if (plan.mine !== false) mine(op, plan);
      if (plan.lost) throw new Error('Connection lost after admission');
      return hashOf(op);
    }
    throw new Error(`Unexpected RPC ${method}`);
  };
  const create = () => createPlayerFlow({ request, provider, manifest, storage: store, receiptTimeoutMs: 1, pollIntervalMs: 1 });
  return { flow: create(), create, calls, signatures, sent, values, control, chain, nonce, mine, operationCalls };
}

async function ownerPending(env, plan = { reject: true }) {
  await env.flow.connect();
  env.control.plans.push(plan);
  await assert.rejects(env.flow.enableSession(), /SEND_UNCERTAIN|RECEIPT_UNRESOLVED/);
  return { ...env.flow.getSnapshot().pending };
}
async function sessionPending(env, plan = { reject: true }) {
  await env.flow.connect(); await env.flow.enableSession();
  env.control.plans.push(plan);
  await assert.rejects(env.flow.submitRoom([1, 1, 1]), /SEND_UNCERTAIN|RECEIPT_UNRESOLVED/);
  return { ...env.flow.getSnapshot().pending };
}
function assertCancellation(env, op, original) {
  assert.equal(op.nonce >> 64n, 0n, 'Recovery must be owner-signed on the owner nonce lane');
  assert.equal(op.signature.length, 132);
  assert.equal(op.paymasterAndData, SPONSORED_DATA);
  const calls = env.operationCalls(op);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].target.toLowerCase(), T4.entryPoint.toLowerCase());
  assert.equal(calls[0].value, 0n);
  const decoded = decodeFunctionData({ abi: entryPoint09Abi, data: calls[0].callData });
  assert.equal(decoded.functionName, 'incrementNonce');
  assert.equal(decoded.args[0], BigInt(original.nonce) >> 64n);
}
function assertConsumed(env, row) {
  const snapshot = env.flow.getSnapshot();
  assert.equal(snapshot.pending, null);
  assert.equal(snapshot.recoveryPending, null);
  const archived = snapshot.resolvedOperations.find(receipt => receipt.hash === row.hash);
  assert(archived, 'Keep the original operation in the durable audit history');
  assert.equal(archived.status, 'nonce-consumed', 'No original receipt means execution outcome is unknown');
  assert.equal(archived.transactionHash, undefined, 'Cancellation receipt must not be presented as original execution proof');
  assert(!env.calls.some(call => call.method === 'eth_sendTransaction'), 'There is no player-funded fallback');
}

test('pre-admission rejection with no receipt requires explicit cancellation before retry and revoke', async () => {
  const env = environment(), original = await ownerPending(env);
  await assert.rejects(env.flow.reconcilePending(), /RECEIPT_UNRESOLVED/);
  await assert.rejects(env.flow.enableSession(), /UNRESOLVED/);
  assert.equal(env.sent.length, 1);
  await env.flow.cancelPending();
  assertCancellation(env, env.sent[1], original);
  assert.equal(env.sent[1].nonce, BigInt(original.nonce));
  assert.equal(env.nonce(0n), BigInt(original.nonce) + 2n, 'Validation and incrementNonce both consume owner sequence numbers');
  assertConsumed(env, original);
  const cancellationBlock = env.chain.evidence.get(hashOf(env.sent[1])).receipt.blockNumber;
  assert(env.calls.some(call => call.functionName === 'getNonce' && call.params[1] === cancellationBlock),
    'The cancellation must prove nonce consumption at its confirmed receipt block');
  await env.flow.enableSession(); await env.flow.revokeSession();
  assert.equal(env.flow.getSnapshot().session.enabled, false);
  assert.equal(env.sent.length, 4);
});

test('accepted operation with lost admission response is fenced without an automatic retry', async () => {
  const env = environment(), original = await ownerPending(env, { mine: false, lost: true });
  assert.equal(env.sent.length, 1);
  await env.flow.cancelPending();
  assertConsumed(env, original);
  assert.throws(() => env.mine(env.sent[0]), /invalid account nonce/);
  assert.equal(env.sent.length, 2);
});

test('a canonical original receipt resolves lost admission before another wallet signature', async () => {
  const env = environment(), original = await ownerPending(env, { lost: true });
  const sends = env.sent.length, prompts = env.signatures.length;
  await env.flow.cancelPending();
  assert.equal(env.sent.length, sends); assert.equal(env.signatures.length, prompts);
  assert.equal(env.flow.getSnapshot().pending, null);
  assert.equal(env.flow.getSnapshot().recoveryPending, null);
  assert(env.flow.getSnapshot().receipts.some(receipt => receipt.hash === original.hash && receipt.status === 'confirmed'));
  assert.equal(env.flow.getSnapshot().session.enabled, true);
  await env.flow.revokeSession();
});

test('session-lane cancellation preserves the grant, permits a safe retry, and permits owner revocation', async () => {
  const env = environment(), original = await sessionPending(env);
  const ownerNonce = env.nonce(0n), signaturesBefore = env.signatures.length;
  assert.equal(BigInt(original.nonce) >> 64n, sessionLane);
  await env.flow.cancelPending();
  assertCancellation(env, env.sent[2], original);
  assert.equal(env.sent[2].nonce, ownerNonce);
  assert.equal(env.signatures.length, signaturesBefore + 1);
  assert.equal(env.nonce(sessionLane), BigInt(original.nonce) + 1n);
  assertConsumed(env, original);
  assert.equal(env.flow.getSnapshot().session.enabled, true);
  assert.equal(env.flow.getSnapshot().room.settled, false);
  await env.flow.submitRoom([1, 1, 1]);
  assert.equal(env.flow.getSnapshot().room.settled, true);
  assert.equal(env.signatures.length, signaturesBefore + 1, 'The existing session signer remains usable after recovery');
  await env.flow.revokeSession();
  assert.equal(env.flow.getSnapshot().session.enabled, false);
});

test('delayed original session operation can execute before cancellation without a false cancelled result', async () => {
  const env = environment(), original = await sessionPending(env, { mine: false, lost: true });
  const delayed = env.sent[1];
  env.control.hidden.add(original.hash);
  env.control.plans.push({ beforeAdmission: () => env.mine(delayed) });
  await env.flow.cancelPending();
  assertConsumed(env, original);
  assert.equal(env.nonce(sessionLane), BigInt(original.nonce) + 2n);
  assert.equal(env.flow.getSnapshot().room.settled, true,
    'Nonce consumption must not claim that the original operation failed to execute');
});

test('same-owner nonce race retains both journals until a read-only status check proves consumption', async () => {
  const env = environment(), original = await ownerPending(env, { mine: false, lost: true });
  env.control.hidden.add(original.hash);
  env.control.plans.push({ beforeAdmission: () => env.mine(env.sent[0]) });
  await assert.rejects(env.flow.cancelPending(), /SEND_UNCERTAIN|RECEIPT_UNRESOLVED/);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert(env.flow.getSnapshot().recoveryPending, 'An uncertain cancellation must remain separately journaled');
  const sends = env.sent.length;
  await env.flow.reconcilePending();
  assert.equal(env.sent.length, sends, 'Checking a nonce race must not send another operation');
  assertConsumed(env, original);
  assert.equal(env.flow.getSnapshot().session.enabled, true);
  await env.flow.revokeSession();
});

test('reload preserves both pending operations and checks recovery first without resending', async () => {
  const env = environment(), original = await sessionPending(env);
  env.control.plans.push({ mine: false, lost: true });
  await assert.rejects(env.flow.cancelPending(), /SEND_UNCERTAIN/);
  const recovery = { ...env.flow.getSnapshot().recoveryPending };
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  const sends = env.sent.length, prompts = env.signatures.length;
  for (const action of [() => env.flow.cancelPending(), () => env.flow.submitRoom([1, 1, 1]),
    () => env.flow.enableSession(), () => env.flow.revokeSession()]) await assert.rejects(action);
  assert.equal(env.sent.length, sends); assert.equal(env.signatures.length, prompts);
  env.flow.destroy(); env.flow = env.create(); await env.flow.connect();
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert.equal(env.flow.getSnapshot().recoveryPending.hash, recovery.hash);
  assert.equal(env.flow.getSnapshot().session.signerAvailable, false);
  env.mine(env.sent.at(-1));
  const checked = [];
  env.control.onReceipt = hash => { checked.push(hash); };
  await env.flow.reconcilePending();
  assert.equal(checked[0], recovery.hash);
  assert.equal(env.sent.length, sends);
  assertConsumed(env, original);
  for (const value of env.values.values()) assert(!/privateKey|signature|secret/i.test(value));
  await env.flow.revokeSession();
});

test('missing cancellation receipt retains both operations and never retries admission', async () => {
  const env = environment(), original = await sessionPending(env);
  env.control.plans.push({ mine: false });
  await assert.rejects(env.flow.cancelPending(), /RECEIPT_UNRESOLVED/);
  const recovery = env.flow.getSnapshot().recoveryPending;
  for (let index = 0; index < 2; index++) await assert.rejects(env.flow.reconcilePending(), /RECEIPT_UNRESOLVED/);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert.equal(env.flow.getSnapshot().recoveryPending.hash, recovery.hash);
  assert.equal(env.sent.length, 3);
});

test('spoofed cancellation receipt cannot clear the original or pending recovery', async () => {
  const env = environment(), original = await sessionPending(env);
  env.control.plans.push({ hide: true });
  await assert.rejects(env.flow.cancelPending(), /RECEIPT_UNRESOLVED/);
  const recovery = env.flow.getSnapshot().recoveryPending;
  const receipt = env.chain.evidence.get(recovery.hash).receipt;
  receipt.logs[0].address = contracts.RoomVerifier;
  env.control.hidden.delete(recovery.hash);
  await assert.rejects(env.flow.reconcilePending(), /CANONICAL_OPERATION_EVENT_MISSING/);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert.equal(env.flow.getSnapshot().recoveryPending.hash, recovery.hash);
});

test('failed cancellation execution leaves the session operation pending for a later explicit cancellation', async () => {
  const env = environment(), original = await sessionPending(env);
  env.control.plans.push({ success: false });
  await assert.rejects(env.flow.cancelPending(), /EXECUTION_FAILED/);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert.equal(env.flow.getSnapshot().recoveryPending, null);
  assert.equal(env.nonce(sessionLane), BigInt(original.nonce));
  assert(env.flow.getSnapshot().receipts.some(receipt => receipt.status === 'execution-failed'));
  await assert.rejects(env.flow.revokeSession(), /UNRESOLVED/);
  await env.flow.cancelPending();
  assertConsumed(env, original);
});

test('successful cancellation receipt with unchanged target nonce does not authorize clearing', async () => {
  const env = environment(), original = await sessionPending(env);
  env.control.nonceOverride = (lane, block) => lane === sessionLane && block !== 'latest' ? BigInt(original.nonce) : undefined;
  await assert.rejects(env.flow.cancelPending(), /NONCE/);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert(env.flow.getSnapshot().recoveryPending, 'Keep recovery evidence pending until the block-scoped proof is complete');
  assert(!env.flow.getSnapshot().resolvedOperations.some(receipt => receipt.hash === original.hash));
});

for (const blockNumber of [undefined, 'latest']) {
  test(`cancellation receipt with invalid block ${blockNumber} cannot substitute a latest nonce check`, async () => {
    const env = environment(), original = await sessionPending(env);
    env.control.onReceipt = hash => {
      if (hash !== original.hash && env.chain.evidence.has(hash)) env.chain.evidence.get(hash).receipt.blockNumber = blockNumber;
    };
    await assert.rejects(env.flow.cancelPending(), /BLOCK|RECEIPT/);
    assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
    assert(env.flow.getSnapshot().recoveryPending);
    assert(!env.flow.getSnapshot().resolvedOperations.some(receipt => receipt.hash === original.hash));
  });
}

test('sponsor outage before cancellation neither prompts the wallet nor falls back to player funding', async () => {
  const env = environment(), original = await sessionPending(env);
  env.control.deposit = 0n;
  const sends = env.sent.length, prompts = env.signatures.length;
  await assert.rejects(env.flow.cancelPending(), /SPONSOR_UNAVAILABLE_NO_PLAYER_CHARGE/);
  assert.equal(env.sent.length, sends); assert.equal(env.signatures.length, prompts);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert.equal(env.flow.getSnapshot().recoveryPending, null);
  assert(!env.calls.some(call => call.method === 'eth_sendTransaction'));
});

test('rejected cancellation signature retains the original without creating a recovery send', async () => {
  const env = environment(), original = await sessionPending(env);
  env.control.rejectSign = true;
  const sends = env.sent.length;
  await assert.rejects(env.flow.cancelPending(), /Rejected/);
  assert.equal(env.sent.length, sends);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  assert.equal(env.flow.getSnapshot().recoveryPending, null);
});

test('failed durable cancellation write prevents broadcast and preserves original durable evidence', async () => {
  const env = environment(), original = await sessionPending(env);
  const sends = env.sent.length;
  env.control.rejectWrite = journal => Boolean(journal.recoveryPending);
  await assert.rejects(env.flow.cancelPending(), /CANNOT_SAVE_OPERATION_JOURNAL/);
  assert.equal(env.sent.length, sends);
  assert.equal(env.flow.getSnapshot().pending.hash, original.hash);
  for (const value of env.values.values()) {
    const journal = JSON.parse(value);
    assert.equal(journal.pending.hash, original.hash);
    assert.equal(journal.recoveryPending ?? null, null);
  }
  assert.equal(env.flow.getSnapshot().recoveryPending, null, 'An unbroadcast recovery must not create a new local dead-end');
  env.control.rejectWrite = null;
  await env.flow.cancelPending();
  assertConsumed(env, original);
});

for (const lane of [123456n, sessionLane]) {
  test(`saved owner operation with wrong nonce lane ${lane} cannot be signed or cancelled`, async () => {
    const env = environment(); await ownerPending(env);
    env.flow.destroy();
    for (const [key, value] of env.values) {
      const journal = JSON.parse(value);
      journal.pending.nonce = (lane << 64n).toString();
      env.values.set(key, JSON.stringify(journal));
    }
    env.flow = env.create();
    const sends = env.sent.length, prompts = env.signatures.length;
    let connectError;
    try { await env.flow.connect(); } catch (error) { connectError = error; }
    if (connectError) assert.match(connectError.message, /NONCE|LANE|PENDING|JOURNAL/);
    else await assert.rejects(env.flow.cancelPending(), /NONCE|LANE|PENDING|JOURNAL/);
    assert.equal(env.sent.length, sends); assert.equal(env.signatures.length, prompts);
  });
}

test('saved session operation cannot use the owner lane as proof that its session nonce was consumed', async () => {
  const env = environment(); await sessionPending(env);
  env.flow.destroy();
  for (const [key, value] of env.values) {
    const journal = JSON.parse(value);
    journal.pending.nonce = '0';
    env.values.set(key, JSON.stringify(journal));
  }
  env.flow = env.create();
  const sends = env.sent.length, prompts = env.signatures.length;
  let connectError;
  try { await env.flow.connect(); } catch (error) { connectError = error; }
  if (connectError) assert.match(connectError.message, /NONCE|LANE|PENDING|JOURNAL/);
  else await assert.rejects(env.flow.cancelPending(), /NONCE|LANE|PENDING|JOURNAL/);
  assert.equal(env.sent.length, sends); assert.equal(env.signatures.length, prompts);
});
