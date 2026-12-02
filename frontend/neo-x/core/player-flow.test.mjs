import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import solc from 'solc';
import { concat, decodeAbiParameters, decodeFunctionData, encodeAbiParameters, encodeEventTopics,
  encodeFunctionData, encodeFunctionResult, keccak256, parseAbiParameters, toHex, zeroAddress } from 'viem';
import { entryPoint09Abi, getUserOperationHash, toUserOperation } from 'viem/account-abstraction';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { accountInitialization, buildSession, createPlayerFlow, executeBatch, executeCall,
  SPONSORED_DATA, T4, validateManifest, validateOperationReceipt } from './player-flow.mjs';
import { NexusAbi, NexusAccountFactoryAbi, NexusBootstrapAbi, K1MeeValidatorAbi, SmartSessionAbi } from './abis.mjs';

const sources = Object.fromEntries(['RoomRules.sol', 'RoomVerifierCore.sol', 'T4PlayerRoomVerifier.sol'].map(name =>
  [name, { content: fs.readFileSync(new URL(`../contracts/${name}`, import.meta.url), 'utf8') }]));
const compiled = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources,
  settings: { outputSelection: { '*': { '*': ['abi'] } } } })));
assert(!compiled.errors?.some(e => e.severity === 'error'), JSON.stringify(compiled.errors));
const verifierAbi = compiled.contracts['T4PlayerRoomVerifier.sol'].T4PlayerRoomVerifier.abi;
const contracts = Object.fromEntries(['Nexus', 'NexusAccountFactory', 'NexusBootstrap', 'K1MeeValidator',
  'SmartSession', 'UniActionPolicy', 'TimeFramePolicy', 'MandatoryPaymasterPolicy', 'RoomVerifier']
  .map((name, i) => [name, toHex(i + 1, { size: 20 })]));
const manifest = { chainId: T4.chainId, contracts, runtimeHashes: Object.fromEntries(Object.keys(contracts).map(k => [k, keccak256('0x6000')])), verifierAbi };
const player = toHex(100, { size: 20 });
const emptyResult = { hp: 0, monsterHp: 0, potions: 0, potionsUsed: 0, rng: 0, turns: 0, outcome: 0, gold: 0 };
const start = { hp: 100, maxHp: 100, monsterHp: 30, monsterDamage: 5, potions: 3, weapon: 0, armor: 0 };
const settledResult = { hp: 90, monsterHp: 0, potions: 3, potionsUsed: 0, rng: 123, turns: 3, outcome: 1, gold: 5 };

function storedMemory() {
  const values = new Map(); return { values, getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
}
function hashOf(op) {
  return getUserOperationHash({ chainId: T4.chainId, entryPointAddress: T4.entryPoint,
    entryPointVersion: '0.9', userOperation: toUserOperation(op) });
}
function sampleOp() {
  return { sender: player, nonce: 0n, initCode: '0x', callData: executeCall(contracts.RoomVerifier, '0x12345678'),
    accountGasLimits: concat([toHex(3_000_000n, { size: 16 }), toHex(2_000_000n, { size: 16 })]),
    preVerificationGas: 200_000n, gasFees: concat([toHex(22_000_000_000n, { size: 16 }), toHex(42_000_000_000n, { size: 16 })]),
    paymasterAndData: SPONSORED_DATA, signature: `0x${'ab'.repeat(65)}` };
}
function evidence(op, success = true) {
  const hash = hashOf(op), transactionHash = keccak256(concat([hash, '0x01']));
  const event = entryPoint09Abi.find(x => x.type === 'event' && x.name === 'UserOperationEvent');
  const topics = encodeEventTopics({ abi: [event], eventName: 'UserOperationEvent',
    args: { userOpHash: hash, sender: player, paymaster: T4.paymaster } });
  const log = { address: T4.entryPoint, topics,
    data: encodeAbiParameters(event.inputs.filter(i => !i.indexed), [op.nonce, success, 1000n, 200n]) };
  const receipt = { status: '0x1', to: T4.entryPoint, transactionHash, blockNumber: '0x40', logs: [log] };
  const transaction = { to: T4.entryPoint, hash: transactionHash,
    input: encodeFunctionData({ abi: entryPoint09Abi, functionName: 'handleOps', args: [[op], toHex(99, { size: 20 })] }) };
  const row = { account: player, hash, nonce: op.nonce.toString(), callDataHash: keccak256(op.callData), initCodeHash: keccak256(op.initCode) };
  return { row, receipt, transaction };
}

/** Mock external RPC only; validates client state/signing/recovery, not EVM contract security. */
function environment({ failSend = false, hiddenReceipt = false, rejectSign = false, deposit = 10n ** 20n,
  chainId = T4.chainId, walletChain = T4.chainId, store = storedMemory() } = {}) {
  const signer = privateKeyToAccount(generatePrivateKey());
  const calls = [], signatures = [], chain = { time: 1800000000n, deployed: false, enabled: new Set(),
    nonce: new Map(), pendingEvidence: null, sendCount: 0, failSend, hiddenReceipt,
    room: { initialized: false, settled: false, runId: 1n, roomId: 1, nonce: 0n, seed: 1,
      startHash: keccak256('0x11'), start, result: { ...emptyResult }, unlockedRoom: 0 } };
  const listeners = new Map();
  const provider = { on: (event, callback) => listeners.set(event, callback), removeListener: e => listeners.delete(e),
    request: async ({ method, params }) => {
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [signer.address];
      if (method === 'eth_chainId') return toHex(walletChain);
      if (method === 'personal_sign') {
        signatures.push(params);
        if (rejectSign) throw Object.assign(new Error('Rejected'), { code: 4001 });
        assert.equal(params[1], signer.address);
        return signer.signMessage({ message: { raw: params[0] } });
      }
      throw new Error(`Unexpected wallet request ${method}`);
    } };
  const abiByAddress = { [contracts.Nexus]: NexusAbi, [contracts.NexusAccountFactory]: NexusAccountFactoryAbi,
    [contracts.NexusBootstrap]: NexusBootstrapAbi, [contracts.K1MeeValidator]: K1MeeValidatorAbi,
    [contracts.SmartSession]: SmartSessionAbi, [contracts.RoomVerifier]: verifierAbi, [T4.entryPoint]: entryPoint09Abi };
  function permission(session) { return keccak256(encodeFunctionData({ abi: SmartSessionAbi, functionName: 'getPermissionId', args: [session] })); }
  function applyCall(target, data) {
    if (target.toLowerCase() === contracts.RoomVerifier.toLowerCase()) {
      const decoded = decodeFunctionData({ abi: verifierAbi, data });
      if (decoded.functionName === 'register') chain.room.initialized = true;
      if (decoded.functionName === 'submitRoom') { chain.room.settled = true; chain.room.nonce++; chain.room.result = { ...settledResult }; chain.room.unlockedRoom = 2; }
    } else if (target.toLowerCase() === contracts.SmartSession.toLowerCase()) {
      const decoded = decodeFunctionData({ abi: SmartSessionAbi, data });
      if (decoded.functionName === 'enableSessions') chain.enabled.add(permission(decoded.args[0][0]));
      if (decoded.functionName === 'removeSession') chain.enabled.delete(decoded.args[0]);
    } else throw new Error('Unexpected transaction target');
  }
  const request = async (method, params = [], bundler = false) => {
    calls.push({ method, params, bundler });
    if (method === 'eth_chainId') return toHex(chainId);
    if (method === 'eth_supportedEntryPoints') return [T4.entryPoint];
    if (method === 'eth_getCode') return params[0].toLowerCase() === player.toLowerCase() && !chain.deployed ? '0x' : '0x6000';
    if (method === 'eth_getBlockByNumber') return { timestamp: toHex(chain.time), baseFeePerGas: toHex(20_000_000_000n) };
    if (method === 'eth_maxPriorityFeePerGas') return toHex(20_000_000_000n);
    if (method === 'eth_getBalance') return '0x0';
    if (method === 'eth_getUserOperationReceipt') return chain.hiddenReceipt ? null : chain.pendingEvidence ? { receipt: chain.pendingEvidence.receipt } : null;
    if (method === 'eth_getTransactionReceipt') return chain.pendingEvidence?.receipt ?? null;
    if (method === 'eth_getTransactionByHash') return chain.pendingEvidence?.transaction ?? null;
    if (method === 'eth_call') {
      const { to, data } = params[0];
      if (to.toLowerCase() === contracts.MandatoryPaymasterPolicy.toLowerCase()) {
        const sessionGetter = keccak256(toHex('SMART_SESSION()')).slice(0, 10);
        return encodeAbiParameters(parseAbiParameters('address'), [data === sessionGetter ? contracts.SmartSession : T4.paymaster]);
      }
      const abi = abiByAddress[to] ?? abiByAddress[Object.keys(abiByAddress).find(k => k.toLowerCase() === to.toLowerCase())];
      assert(abi, `No ABI for ${to}`);
      const { functionName: fn, args = [] } = decodeFunctionData({ abi, data });
      let result;
      if (fn === 'entryPoint') result = T4.entryPoint;
      else if (fn === 'ACCOUNT_IMPLEMENTATION') result = contracts.Nexus;
      else if (fn === 'computeAccountAddress') result = player;
      else if (fn === 'smartAccountOwners') result = signer.address;
      else if (fn === 'getRoom') result = chain.room;
      else if (fn === 'getPermissionId') result = permission(args[0]);
      else if (fn === 'isPermissionEnabled') result = chain.enabled.has(args[0]);
      else if (fn === 'areUserOpPoliciesEnabled' || fn === 'areActionsEnabled') result = true;
      else if (fn === 'getNonce') result = chain.nonce.get(args[1].toString()) ?? 0n;
      else if (fn === 'balanceOf') result = args[0].toLowerCase() === T4.paymaster.toLowerCase() ? deposit : 0n;
      else if (fn === 'getUserOpHash') result = hashOf(args[0]);
      else if (fn === 'handleOps') return '0x';
      else if (fn === 'preview') result = settledResult;
      else throw new Error(`Unhandled read ${fn}`);
      return encodeFunctionResult({ abi, functionName: fn, result });
    }
    if (method === 'eth_sendUserOperation') {
      chain.sendCount++;
      const raw = params[0], op = { ...raw, nonce: BigInt(raw.nonce), preVerificationGas: BigInt(raw.preVerificationGas) };
      assert.equal(op.paymasterAndData, SPONSORED_DATA);
      assert.equal(params[1], T4.entryPoint);
      const decoded = decodeFunctionData({ abi: NexusAbi, data: op.callData });
      const [mode, inner] = decoded.args;
      if (mode.startsWith('0x01')) {
        const [calls] = decodeAbiParameters(parseAbiParameters('(address target,uint256 value,bytes callData)[]'), inner);
        calls.forEach(c => { assert.equal(c.value, 0n); applyCall(c.target, c.callData); });
      } else applyCall(inner.slice(0, 42), `0x${inner.slice(106)}`);
      chain.deployed = true;
      const key = op.nonce >> 64n;
      // Session-key nonce lane uses key<<64; mock getNonce mirrors that convention.
      chain.nonce.set(key.toString(), op.nonce + 1n);
      chain.pendingEvidence = evidence(op);
      if (chain.failSend) throw new Error('Connection lost after bundler accepted');
      return hashOf(op);
    }
    throw new Error(`Unexpected RPC ${method}`);
  };
  // Correct nonzero nonce lanes for fresh sessions.
  const wrapped = async (method, params, bundler) => {
    if (method === 'eth_call' && params[0].to?.toLowerCase() === T4.entryPoint.toLowerCase()) {
      const decoded = decodeFunctionData({ abi: entryPoint09Abi, data: params[0].data });
      if (decoded.functionName === 'getNonce') {
        const key = decoded.args[1]; if (!chain.nonce.has(key.toString())) chain.nonce.set(key.toString(), key << 64n);
      }
    }
    return request(method, params, bundler);
  };
  const flow = createPlayerFlow({ request: wrapped, provider, manifest, storage: store, receiptTimeoutMs: 1, pollIntervalMs: 1 });
  return { flow, request: wrapped, provider, chain, signatures, calls, store, listeners, signer };
}

test('T4-only manifest requires every runtime pin', () => {
  assert.equal(validateManifest(manifest), manifest);
  assert.throws(() => validateManifest({ ...manifest, chainId: 47763 }), /T4_ONLY/);
  assert.throws(() => validateManifest({ ...manifest, runtimeHashes: {} }), /MISSING_RUNTIME_HASH/);
});

test('counterfactual identity is stable for owner/verifier and changes with verifier', () => {
  const owner = toHex(200, { size: 20 });
  assert.deepEqual(accountInitialization(owner, contracts), accountInitialization(owner, contracts));
  assert.notEqual(accountInitialization(owner, contracts).salt,
    accountInitialization(owner, { ...contracts, RoomVerifier: toHex(999, { size: 20 }) }).salt);
});

test('session explicitly binds account, chain, target, selector, zero native value, expiry and mandatory sponsor', () => {
  const s = buildSession({ account: player, signer: toHex(777, { size: 20 }), contracts, verifierAbi, now: 1000n, validUntil: 8200n });
  assert.equal(s.userOpPolicies.length, 2);
  assert.equal(s.userOpPolicies[1].policy, contracts.MandatoryPaymasterPolicy);
  assert.equal(s.actions[0].actionTarget, contracts.RoomVerifier);
  assert.equal(s.actions.length, 1);
  assert(s.permitERC4337Paymaster);
  const [policy] = decodeAbiParameters(parseAbiParameters('(uint256 valueLimitPerUse,(uint256 length,(uint8 condition,uint64 offset,bool isLimited,bytes32 ref,(uint256 limit,uint256 used) usage)[16] rules) paramRules)'), s.actions[0].actionPolicies[0].initData);
  assert.equal(policy.valueLimitPerUse, 0n); assert.equal(policy.paramRules.length, 4n);
  assert.equal(BigInt(policy.paramRules.rules[0].ref), BigInt(player));
  assert.equal(BigInt(policy.paramRules.rules[1].ref), BigInt(T4.chainId));
  assert.equal(BigInt(policy.paramRules.rules[2].ref), BigInt(contracts.RoomVerifier));
  assert.equal(BigInt(policy.paramRules.rules[3].ref), 1n);
  assert.throws(() => buildSession({ account: player, signer: player, contracts, verifierAbi, now: 1000n, validUntil: 8201n }), /INVALID_SESSION_EXPIRY/);
});

test('owner registration/grant batch uses standard atomic batch mode and zero-value calls', () => {
  const data = executeBatch([{ target: contracts.RoomVerifier, data: '0x12345678' }, { target: contracts.SmartSession, data: '0x12345678' }]);
  const decoded = decodeFunctionData({ abi: NexusAbi, data });
  assert.equal(decoded.args[0], `0x01${'00'.repeat(31)}`);
  const [calls] = decodeAbiParameters(parseAbiParameters('(address target,uint256 value,bytes callData)[]'), decoded.args[1]);
  assert.equal(calls.length, 2); calls.forEach(c => assert.equal(c.value, 0n));
});

test('wrong wallet/RPC chain stops before signatures and sends', async () => {
  for (const opts of [{ chainId: 47763 }, { walletChain: 1 }]) {
    const env = environment(opts);
    await assert.rejects(env.flow.connect(), /WRONG_NETWORK/);
    assert.equal(env.chain.sendCount, 0); assert.equal(env.signatures.length, 0);
  }
});

test('fresh wallet grants+registers, session submits with no extra owner prompt, owner revokes', async () => {
  const env = environment();
  await env.flow.connect();
  assert.equal(env.signatures.length, 0);
  const grant = await env.flow.enableSession();
  assert.equal(grant.status, 'confirmed'); assert.equal(env.signatures.length, 1);
  assert(env.flow.getSnapshot().room.initialized); assert(env.flow.getSnapshot().session.enabled);
  const room = await env.flow.submitRoom([1, 1, 1]);
  assert.equal(room.status, 'confirmed'); assert.equal(env.signatures.length, 1, 'room must use memory-only session signer');
  assert(env.flow.getSnapshot().room.settled);
  const revoke = await env.flow.revokeSession();
  assert.equal(revoke.status, 'confirmed'); assert.equal(env.signatures.length, 2);
  assert.equal(env.flow.getSnapshot().session.enabled, false);
  assert.equal(env.flow.getSnapshot().session.signerAvailable, false);
  assert.equal(env.chain.sendCount, 3);
  assert.equal(env.flow.getSnapshot().receipts.length, 3);
  assert(!env.calls.some(c => c.method === 'eth_sendTransaction'));
});

test('sponsor shortage never invokes owner signer or sends player-paid operation', async () => {
  const env = environment({ deposit: 0n }); await env.flow.connect();
  await assert.rejects(env.flow.enableSession(), /SPONSOR_UNAVAILABLE_NO_PLAYER_CHARGE/);
  assert.equal(env.signatures.length, 0); assert.equal(env.chain.sendCount, 0);
});

test('rejected wallet signature sends nothing and leaves no pending operation', async () => {
  const env = environment({ rejectSign: true }); await env.flow.connect();
  await assert.rejects(env.flow.enableSession(), /Rejected/);
  assert.equal(env.chain.sendCount, 0); assert.equal(env.flow.getSnapshot().pending, null);
});

test('post-admission network failure is journaled, cannot retry, reconciles exact receipt', async () => {
  const env = environment({ failSend: true }); await env.flow.connect();
  await assert.rejects(env.flow.enableSession(), /SEND_UNCERTAIN_CHECK_STATUS/);
  assert.equal(env.chain.sendCount, 1);
  assert.equal(env.flow.getSnapshot().pending.status, 'unresolved');
  await assert.rejects(env.flow.enableSession(), /UNRESOLVED_OPERATION/);
  assert.equal(env.chain.sendCount, 1);
  const receipt = await env.flow.reconcilePending();
  assert.equal(receipt.status, 'confirmed'); assert.equal(env.flow.getSnapshot().pending, null);
});

test('missing receipt stays unresolved; repeated check never submits again', async () => {
  const env = environment({ hiddenReceipt: true }); await env.flow.connect();
  await assert.rejects(env.flow.enableSession(), /RECEIPT_UNRESOLVED/);
  await assert.rejects(env.flow.reconcilePending(), /RECEIPT_UNRESOLVED/);
  assert.equal(env.chain.sendCount, 1); assert(env.flow.getSnapshot().pending);
});

test('journal persists public facts only, restores pending proof but not session key', async () => {
  const env = environment({ failSend: true }); await env.flow.connect();
  await assert.rejects(env.flow.enableSession(), /SEND_UNCERTAIN/);
  const json = [...env.store.values.values()][0];
  assert(!/privateKey|signature|secret/i.test(json));
  env.flow.destroy();
  const restored = createPlayerFlow({ request: env.request, provider: env.provider, manifest, storage: env.store, receiptTimeoutMs: 1 });
  await restored.connect();
  assert.equal(restored.getSnapshot().session.signerAvailable, false);
  await restored.reconcilePending();
  await assert.rejects(restored.submitRoom([1, 1, 1]), /SESSION_REQUIRES_OWNER_APPROVAL/);
  await assert.rejects(restored.enableSession(), /REVOKE_EXISTING_SESSION_FIRST/);
  env.chain.failSend = false;
  await restored.revokeSession();
  await restored.enableSession();
  assert(restored.getSnapshot().session.signerAvailable);
});

test('session expiry and changed wallet block session submissions', async () => {
  const env = environment(); await env.flow.connect(); await env.flow.enableSession();
  env.chain.time += 7200n;
  await assert.rejects(env.flow.submitRoom([1, 1, 1]), /SESSION_EXPIRED/);
  assert.equal(env.chain.sendCount, 1);
  env.listeners.get('accountsChanged')(['0x000000000000000000000000000000000000beef']);
  assert.equal(env.flow.getSnapshot().session.signerAvailable, false);
  await assert.rejects(env.flow.revokeSession(), /WALLET_CHANGED/);
  assert.equal(env.chain.sendCount, 1);
});

test('a failed durable journal write prevents broadcast', async () => {
  const env = environment(); await env.flow.connect();
  env.store.setItem = () => { throw new Error('Quota exceeded'); };
  await assert.rejects(env.flow.enableSession(), /CANNOT_SAVE_OPERATION_JOURNAL/);
  assert.equal(env.chain.sendCount, 0);
});

test('receipt validation rejects forged log emitter, self-funded payer, calldata mismatch and wrong hash', () => {
  const valid = evidence(sampleOp());
  assert(validateOperationReceipt(valid.row, valid.receipt, valid.transaction).executionSucceeded);
  const wrongEmitter = { ...valid.receipt, logs: valid.receipt.logs.map(l => ({ ...l, address: contracts.RoomVerifier })) };
  assert.throws(() => validateOperationReceipt(valid.row, wrongEmitter, valid.transaction), /CANONICAL_OPERATION_EVENT_MISSING/);
  assert.throws(() => validateOperationReceipt({ ...valid.row, callDataHash: keccak256('0x11') }, valid.receipt, valid.transaction), /OPERATION_PAYLOAD_MISMATCH/);
  assert.throws(() => validateOperationReceipt(valid.row, valid.receipt, { ...valid.transaction, hash: keccak256('0x22') }), /TRANSACTION_HASH_MISMATCH/);
  const wrongPayer = structuredClone(valid.receipt); wrongPayer.logs[0].topics[3] = toHex(0, { size: 32 });
  assert.throws(() => validateOperationReceipt(valid.row, wrongPayer, valid.transaction), /UNEXPECTED_PAYER/);
});

test('successful outer transaction does not conceal failed inner execution', () => {
  const e = evidence(sampleOp(), false);
  assert.equal(validateOperationReceipt(e.row, e.receipt, e.transaction).executionSucceeded, false);
});
