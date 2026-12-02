import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import solc from 'solc';
import { concat, decodeAbiParameters, decodeFunctionData, encodeAbiParameters, encodeEventTopics,
  encodeFunctionData, encodeFunctionResult, keccak256, parseAbiParameters, toHex } from 'viem';
import { entryPoint09Abi, getUserOperationHash, toUserOperation } from 'viem/account-abstraction';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { createPlayerFlow, FlowError, SPONSORED_DATA, T4 } from './player-flow.mjs';
import { NexusAbi, NexusAccountFactoryAbi, NexusBootstrapAbi, K1MeeValidatorAbi, SmartSessionAbi } from './abis.mjs';

const sources = Object.fromEntries(['RoomRules.sol', 'RoomVerifierCore.sol', 'T4PlayerRoomVerifier.sol'].map(name =>
  [name, { content: fs.readFileSync(new URL(`../contracts/${name}`, import.meta.url), 'utf8') }]));
const compiled = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources,
  settings: { outputSelection: { '*': { '*': ['abi'] } } } })));
assert(!compiled.errors?.some(error => error.severity === 'error'), JSON.stringify(compiled.errors));
const verifierAbi = compiled.contracts['T4PlayerRoomVerifier.sol'].T4PlayerRoomVerifier.abi;
const contracts = Object.fromEntries(['Nexus', 'NexusAccountFactory', 'NexusBootstrap', 'K1MeeValidator',
  'SmartSession', 'UniActionPolicy', 'TimeFramePolicy', 'MandatoryPaymasterPolicy', 'RoomVerifier']
  .map((name, i) => [name, toHex(i + 1, { size: 20 })]));
const manifest = { chainId: T4.chainId, contracts, verifierAbi,
  runtimeHashes: Object.fromEntries(Object.keys(contracts).map(name => [name, keccak256('0x6000')])) };
const player = toHex(100, { size: 20 });
const start = { hp: 100, maxHp: 100, monsterHp: 30, monsterDamage: 5, potions: 3, weapon: 0, armor: 0 };
const emptyResult = { hp: 0, monsterHp: 0, potions: 0, potionsUsed: 0, rng: 0, turns: 0, outcome: 0, gold: 0 };
const settledResult = { hp: 90, monsterHp: 0, potions: 3, potionsUsed: 0, rng: 123, turns: 3, outcome: 1, gold: 5 };
const hashOf = op => getUserOperationHash({ chainId: T4.chainId, entryPointAddress: T4.entryPoint,
  entryPointVersion: '0.9', userOperation: toUserOperation(op) });
const permission = session => keccak256(encodeFunctionData({ abi: SmartSessionAbi,
  functionName: 'getPermissionId', args: [session] }));

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

// All wallet, RPC, admission and receipt responses are local controlled mocks.
// This exercises async lifecycle boundaries, not contract security or a live chain.
function environment({ receiptTimeoutMs = 1, pollIntervalMs = 1 } = {}) {
  const signer = privateKeyToAccount(generatePrivateKey());
  const listeners = new Map(), values = new Map(), calls = [];
  const control = { checkpoint: null, onEvent: null, afterWrite: null, simulations: 0,
    sendCount: 0, signatureCount: 0, failSend: false, hiddenReceipt: false };
  const chain = { time: 1800000000n, deployed: false, enabled: new Set(), nonces: new Map(), evidence: null,
    room: { initialized: false, settled: false, runId: 1n, roomId: 1, nonce: 0n, seed: 1,
      startHash: keccak256('0x11'), start, result: { ...emptyResult }, unlockedRoom: 0 } };
  const store = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); control.afterWrite?.(JSON.parse(value)); } };
  const provider = {
    on: (event, callback) => listeners.set(event, callback),
    removeListener: (event, callback) => { if (listeners.get(event) === callback) listeners.delete(event); },
    request: async ({ method, params }) => {
      calls.push({ transport: 'wallet', method });
      await control.checkpoint?.({ transport: 'wallet', method });
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [signer.address];
      if (method === 'eth_chainId') return toHex(T4.chainId);
      if (method === 'personal_sign') {
        control.signatureCount++;
        assert.equal(params[1], signer.address);
        return signer.signMessage({ message: { raw: params[0] } });
      }
      throw new Error(`Unexpected wallet request ${method}`);
    },
  };
  const abiByAddress = new Map(Object.entries({
    [contracts.Nexus]: NexusAbi, [contracts.NexusAccountFactory]: NexusAccountFactoryAbi,
    [contracts.NexusBootstrap]: NexusBootstrapAbi, [contracts.K1MeeValidator]: K1MeeValidatorAbi,
    [contracts.SmartSession]: SmartSessionAbi, [contracts.RoomVerifier]: verifierAbi, [T4.entryPoint]: entryPoint09Abi,
  }).map(([address, abi]) => [address.toLowerCase(), abi]));
  function applyCall(target, data) {
    const decoded = decodeFunctionData({ abi: abiByAddress.get(target.toLowerCase()), data });
    if (decoded.functionName === 'register') chain.room.initialized = true;
    else if (decoded.functionName === 'enableSessions') chain.enabled.add(permission(decoded.args[0][0]));
    else if (decoded.functionName === 'removeSession') chain.enabled.delete(decoded.args[0]);
    else if (decoded.functionName === 'submitRoom') {
      chain.room.settled = true; chain.room.nonce++; chain.room.result = { ...settledResult }; chain.room.unlockedRoom = 2;
    } else throw new Error(`Unexpected operation ${decoded.functionName}`);
  }
  const request = async (method, params = [], bundler = false) => {
    const abi = method === 'eth_call' ? abiByAddress.get(params[0].to.toLowerCase()) : null;
    const decoded = abi ? decodeFunctionData({ abi, data: params[0].data }) : null;
    const point = { transport: 'rpc', method, functionName: decoded?.functionName, bundler };
    calls.push(point);
    if (decoded?.functionName === 'handleOps') control.simulations++;
    // Count entry into admission even when its response is withheld or lost.
    if (method === 'eth_sendUserOperation') control.sendCount++;
    await control.checkpoint?.(point);
    if (method === 'eth_chainId') return toHex(T4.chainId);
    if (method === 'eth_supportedEntryPoints') return [T4.entryPoint];
    if (method === 'eth_getCode') return params[0].toLowerCase() === player.toLowerCase() && !chain.deployed ? '0x' : '0x6000';
    if (method === 'eth_getBlockByNumber') return { timestamp: toHex(chain.time), baseFeePerGas: toHex(20_000_000_000n) };
    if (method === 'eth_maxPriorityFeePerGas') return toHex(20_000_000_000n);
    if (method === 'eth_getBalance') return '0x0';
    if (method === 'eth_getUserOperationReceipt') return control.hiddenReceipt ? null : chain.evidence ? { receipt: chain.evidence.receipt } : null;
    if (method === 'eth_getTransactionReceipt') return chain.evidence?.receipt ?? null;
    if (method === 'eth_getTransactionByHash') return chain.evidence?.transaction ?? null;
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
      else if (fn === 'getNonce') result = chain.nonces.get(args[1].toString()) ?? args[1] << 64n;
      else if (fn === 'balanceOf') result = args[0].toLowerCase() === T4.paymaster.toLowerCase() ? 10n ** 20n : 0n;
      else if (fn === 'getUserOpHash') result = hashOf(args[0]);
      else if (fn === 'handleOps') return '0x';
      else if (fn === 'preview') result = settledResult;
      else throw new Error(`Unhandled read ${fn}`);
      return encodeFunctionResult({ abi, functionName: fn, result });
    }
    if (method === 'eth_sendUserOperation') {
      const raw = params[0], op = { ...raw, nonce: BigInt(raw.nonce), preVerificationGas: BigInt(raw.preVerificationGas) };
      assert.equal(op.paymasterAndData, SPONSORED_DATA);
      assert.equal(params[1], T4.entryPoint);
      const [mode, inner] = decodeFunctionData({ abi: NexusAbi, data: op.callData }).args;
      if (mode.startsWith('0x01')) {
        const [batch] = decodeAbiParameters(parseAbiParameters('(address target,uint256 value,bytes callData)[]'), inner);
        batch.forEach(call => { assert.equal(call.value, 0n); applyCall(call.target, call.callData); });
      } else applyCall(inner.slice(0, 42), `0x${inner.slice(106)}`);
      chain.deployed = true;
      chain.nonces.set((op.nonce >> 64n).toString(), op.nonce + 1n);
      const hash = hashOf(op), transactionHash = keccak256(concat([hash, '0x01']));
      const event = entryPoint09Abi.find(item => item.type === 'event' && item.name === 'UserOperationEvent');
      chain.evidence = {
        receipt: { status: '0x1', to: T4.entryPoint, transactionHash, blockNumber: '0x40', logs: [{
          address: T4.entryPoint,
          topics: encodeEventTopics({ abi: [event], eventName: 'UserOperationEvent',
            args: { userOpHash: hash, sender: player, paymaster: T4.paymaster } }),
          data: encodeAbiParameters(event.inputs.filter(input => !input.indexed), [op.nonce, true, 1000n, 200n]),
        }] },
        transaction: { to: T4.entryPoint, hash: transactionHash,
          input: encodeFunctionData({ abi: entryPoint09Abi, functionName: 'handleOps', args: [[op], signer.address] }) },
      };
      if (control.failSend) throw new Error('Connection lost after bundler accepted');
      return hash;
    }
    throw new Error(`Unexpected RPC ${method}`);
  };
  const create = () => createPlayerFlow({ request, provider, manifest, storage: store,
    onEvent: event => control.onEvent?.(event), receiptTimeoutMs, pollIntervalMs });
  const flow = create();
  const pauseWhen = predicate => {
    const reached = deferred(), released = deferred();
    control.checkpoint = async point => {
      if (!predicate(point)) return;
      control.checkpoint = null;
      reached.resolve(point);
      await released.promise;
    };
    return { reached: reached.promise, release: released.resolve };
  };
  return { flow, create, control, chain, calls, listeners, values, pauseWhen, owner: signer.address };
}

for (const method of ['eth_requestAccounts', 'eth_accounts']) {
  test(`the first wallet grant may announce the selected account during ${method}`, async t => {
    const env = environment(); t.after(() => env.flow.destroy());
    const gate = env.pauseWhen(point => point.transport === 'wallet' && point.method === method);
    const connected = env.flow.connect();
    await gate.reached;
    env.listeners.get('accountsChanged')([env.owner]);
    gate.release();
    const state = await connected;
    assert.equal(state.owner, env.owner);
    assert.equal(state.detached, false);
    assert.equal(state.session, null);
    assert.equal(env.control.signatureCount, 0);
    assert.equal(env.control.sendCount, 0);
  });
}

test('a different account announcement does not complete first-time wallet approval', async t => {
  const env = environment(); t.after(() => env.flow.destroy());
  const gate = env.pauseWhen(point => point.method === 'eth_requestAccounts');
  const connected = env.flow.connect();
  await gate.reached;
  env.listeners.get('accountsChanged')([toHex(999, { size: 20 })]);
  gate.release();
  await assert.rejects(connected, /WALLET_CHANGED_RECONNECT/);
  assert.equal(env.flow.getSnapshot().account, null);
  assert.equal(env.control.signatureCount, 0);
});

test('an account change during reconnect still detaches the existing owner', async t => {
  const env = environment(); t.after(() => env.flow.destroy());
  await env.flow.connect();
  const gate = env.pauseWhen(point => point.method === 'eth_requestAccounts');
  const connected = env.flow.connect();
  await gate.reached;
  env.listeners.get('accountsChanged')([toHex(999, { size: 20 })]);
  gate.release();
  await assert.rejects(connected, /WALLET_CHANGED_RECONNECT/);
  assert.equal(env.flow.getSnapshot().detached, true);
  assert.equal(env.control.sendCount, 0);
});

const invalidators = {
  accountsChanged: env => env.listeners.get('accountsChanged')([toHex(999, { size: 20 })]),
  chainChanged: env => env.listeners.get('chainChanged')('0x1'),
  disconnect: env => env.listeners.get('disconnect')({ code: 4900 }),
  destroy: env => env.flow.destroy(),
};
const boundaries = {
  'early refresh RPC': point => point.transport === 'rpc' && point.method === 'eth_getBlockByNumber',
  'wallet chain RPC': point => point.transport === 'wallet' && point.method === 'eth_chainId',
  'wallet account RPC': point => point.transport === 'wallet' && point.method === 'eth_accounts',
  personal_sign: point => point.transport === 'wallet' && point.method === 'personal_sign',
  simulation: point => point.functionName === 'handleOps',
  'final chain check': (point, env) => env.control.simulations > 0 && point.transport === 'wallet' && point.method === 'eth_chainId',
  'final account check': (point, env) => env.control.simulations > 0 && point.transport === 'wallet' && point.method === 'eth_accounts',
};

for (const [boundary, matches] of Object.entries(boundaries)) {
  for (const [event, invalidate] of Object.entries(invalidators)) {
    test(`${event} during ${boundary} cancels the old operation before admission`, { timeout: 5000 }, async t => {
      const env = environment(); t.after(() => env.flow.destroy());
      await env.flow.connect();
      const gate = env.pauseWhen(point => matches(point, env));
      const outcome = env.flow.enableSession().then(value => ({ value }), error => ({ error }));
      await gate.reached;
      invalidate(env);
      gate.release();
      const result = await outcome;
      assert(result.error instanceof FlowError, 'The invalidated operation must reject with a controlled flow error');
      assert.equal(env.control.sendCount, 0, 'No stale operation may reach eth_sendUserOperation');
      assert.equal(env.flow.getSnapshot().pending, null, 'A pre-admission cancellation is not an uncertain send');
      assert.equal(Boolean(env.flow.getSnapshot().session?.signerAvailable), false);
      for (const value of env.values.values()) assert.equal(JSON.parse(value).pending, null);
    });
  }
}

for (const callback of ['pending-state', 'journal-write']) {
  test(`lifecycle invalidation from the ${callback} callback still prevents admission`, async t => {
    const env = environment(); t.after(() => env.flow.destroy());
    await env.flow.connect();
    const invalidateIfSending = pending => {
      if (pending?.status !== 'sending') return;
      env.control.onEvent = null; env.control.afterWrite = null;
      invalidators.accountsChanged(env);
    };
    if (callback === 'pending-state') env.control.onEvent = event => {
      if (event.type === 'state') invalidateIfSending(event.state.pending);
    };
    else env.control.afterWrite = journal => invalidateIfSending(journal.pending);
    await assert.rejects(env.flow.enableSession(), FlowError);
    assert.equal(env.control.sendCount, 0);
    assert.equal(env.flow.getSnapshot().pending, null);
    for (const value of env.values.values()) assert.equal(JSON.parse(value).pending, null);
  });
}

for (const [event, invalidate] of Object.entries(invalidators)) {
  test(`${event} in the signature callback prevents a new wallet prompt`, async t => {
    const env = environment(); t.after(() => env.flow.destroy());
    await env.flow.connect();
    env.control.onEvent = event => {
      if (event.type !== 'wallet-signature') return;
      env.control.onEvent = null;
      invalidate(env);
    };
    await assert.rejects(env.flow.enableSession(), FlowError);
    assert.equal(env.calls.filter(call => call.transport === 'wallet' && call.method === 'personal_sign').length, 0);
    assert.equal(env.control.sendCount, 0);
    assert.equal(env.flow.getSnapshot().pending, null);
    assert.equal(env.flow.getSnapshot().session.signerAvailable, false);
  });
}

for (const operation of ['submitRoom', 'revokeSession']) {
  for (const boundary of ['simulation', 'final account check']) {
    for (const [event, invalidate] of Object.entries(invalidators)) {
      test(`${event} during ${operation} ${boundary} prevents an additional admission`, { timeout: 5000 }, async t => {
        const env = environment(); t.after(() => env.flow.destroy());
        await env.flow.connect();
        await env.flow.enableSession();
        env.control.simulations = 0;
        const gate = env.pauseWhen(point => boundaries[boundary](point, env));
        const outcome = env.flow[operation]([1, 1, 1]).then(value => ({ value }), error => ({ error }));
        await gate.reached;
        invalidate(env);
        gate.release();
        assert((await outcome).error instanceof FlowError);
        assert.equal(env.control.sendCount, 1, 'Only the earlier session grant may have been sent');
        assert.equal(env.flow.getSnapshot().pending, null);
        assert.equal(env.flow.getSnapshot().session.signerAvailable, false);
      });
    }
  }
}

for (const [event, invalidate] of Object.entries(invalidators)) {
  for (const failSend of [false, true]) {
    test(`${event} after admission starts preserves the journal when the response is ${failSend ? 'lost' : 'received'}`,
      { timeout: 5000 }, async t => {
        const env = environment(); t.after(() => env.flow.destroy());
        await env.flow.connect();
        env.control.failSend = failSend;
        env.control.hiddenReceipt = true;
        const gate = env.pauseWhen(point => point.method === 'eth_sendUserOperation');
        const outcome = env.flow.enableSession().then(value => ({ value }), error => ({ error }));
        await gate.reached;
        const pending = { ...env.flow.getSnapshot().pending };
        assert.equal(env.control.sendCount, 1);
        assert.match(pending.hash, /^0x[0-9a-f]{64}$/i);
        invalidate(env);
        gate.release();
        assert((await outcome).error, 'An unconfirmed admission must not report success');
        const remaining = env.flow.getSnapshot().pending;
        assert(remaining, 'Lifecycle invalidation must not erase an operation already handed to admission');
        assert.equal(remaining.hash, pending.hash);
        assert.equal(remaining.status, 'unresolved');
        const persisted = [...env.values.values()].map(value => JSON.parse(value));
        assert.equal(persisted[0].pending.hash, pending.hash);
        assert(['sending', 'accepted', 'unresolved'].includes(persisted[0].pending.status),
          'The durable journal must keep an uncertain admission even when a destroyed client stops writing');
        assert.equal(env.control.sendCount, 1);

        // A fresh client is the recovery path even when the original was destroyed.
        env.flow.destroy();
        const restored = env.create(); t.after(() => restored.destroy());
        await restored.connect();
        await assert.rejects(restored.enableSession(), /UNRESOLVED_OPERATION/);
        await assert.rejects(restored.revokeSession(), /UNRESOLVED_OPERATION/);
        await assert.rejects(restored.submitRoom([1, 1, 1]), /UNRESOLVED_OPERATION/);
        assert.equal(env.control.sendCount, 1, 'Reconnect must not turn an uncertain operation into a retry');
        env.control.hiddenReceipt = false;
        const receipt = await restored.reconcilePending();
        assert.equal(receipt.hash, pending.hash);
        assert.equal(receipt.status, 'confirmed');
        assert.equal(restored.getSnapshot().pending, null);
        assert.equal(env.control.sendCount, 1, 'Recovery observes the existing operation only');
      });
  }
}

test('reconnect cannot revive a personal_sign request belonging to the previous lifecycle', { timeout: 5000 }, async t => {
  const env = environment(); t.after(() => env.flow.destroy());
  await env.flow.connect();
  const gate = env.pauseWhen(point => point.method === 'personal_sign');
  const outcome = env.flow.enableSession().then(value => ({ value }), error => ({ error }));
  await gate.reached;
  invalidators.accountsChanged(env);
  // The old operation remains exclusive until its awaited provider promise settles.
  await assert.rejects(env.flow.connect(), /OPERATION_IN_PROGRESS/);
  gate.release();
  assert((await outcome).error);
  assert.equal(env.control.sendCount, 0);
  assert.equal(Boolean(env.flow.getSnapshot().session?.signerAvailable), false);
  await env.flow.connect();
  assert.equal(env.control.sendCount, 0);
  const fresh = await env.flow.enableSession();
  assert.equal(fresh.status, 'confirmed');
  assert.equal(env.control.sendCount, 1, 'Only a new explicitly requested operation may be sent');
});

test('a destroyed receipt poll cannot overwrite a newer client journal when its timer expires', { timeout: 5000 }, async t => {
  const env = environment({ receiptTimeoutMs: 100, pollIntervalMs: 150 });
  t.after(() => env.flow.destroy());
  await env.flow.connect();
  env.control.hiddenReceipt = true;
  const gate = env.pauseWhen(point => point.method === 'eth_getUserOperationReceipt');
  const oldOutcome = env.flow.enableSession().then(value => ({ value }), error => ({ error }));
  await gate.reached;
  gate.release();
  // Drain promise continuations so the old poll has reached its timer wait.
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(env.flow.getSnapshot().busy, true);
  env.flow.destroy();
  const restored = env.create(); t.after(() => restored.destroy());
  await restored.connect();
  env.control.hiddenReceipt = false;
  const receipt = await restored.reconcilePending();
  assert.equal(receipt.status, 'confirmed');
  assert.equal(restored.getSnapshot().pending, null);
  const saved = [...env.values.values()][0];
  assert.equal(JSON.parse(saved).pending, null);
  assert((await oldOutcome).error instanceof FlowError);
  assert.equal([...env.values.values()][0], saved, 'The old timeout must not resurrect or overwrite a reconciled journal');
  assert.equal(env.control.sendCount, 1);
});

test('destroy is terminal and a subsequent connect cannot resurrect the instance', async () => {
  const env = environment();
  await env.flow.connect();
  env.flow.destroy();
  await assert.rejects(env.flow.connect());
  await assert.rejects(env.flow.enableSession());
  assert.equal(env.control.sendCount, 0);
  assert.equal(env.listeners.size, 0);
});
