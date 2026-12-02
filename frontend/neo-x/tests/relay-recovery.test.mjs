import test from 'node:test';
import assert from 'node:assert/strict';
import { concat, encodeFunctionData, encodePacked, parseAbi, toHex } from 'viem';
import { NETWORK, validateSend } from '../server/relay.mjs';
import { executeBatch, executeCall, SPONSORED_DATA } from '../core/player-flow.mjs';
import { NexusAbi, SmartSessionAbi } from '../core/abis.mjs';

const room = toHex(101, { size: 20 });
const session = toHex(102, { size: 20 });
const factory = toHex(103, { size: 20 });
const account = toHex(104, { size: 20 });
const manifest = { contracts: { RoomVerifier: room, SmartSession: session, NexusAccountFactory: factory },
  verifierAbi: parseAbi(['function register()', 'function submitRoom(bytes)']) };
const cancellationAbi = parseAbi(['function incrementNonce(uint192 key)']);
const register = encodeFunctionData({ abi: manifest.verifierAbi, functionName: 'register' });
const revoke = encodeFunctionData({ abi: SmartSessionAbi, functionName: 'removeSession', args: [toHex(1, { size: 32 })] });
const cancel = key => encodeFunctionData({ abi: cancellationAbi, functionName: 'incrementNonce', args: [key] });
const operation = (callData = executeCall(room, register), sender = account) => ({ sender, nonce: '0x0', initCode: '0x',
  callData, accountGasLimits: concat([toHex(3_000_000n, { size: 16 }), toHex(2_000_000n, { size: 16 })]),
  preVerificationGas: '0x30d40',
  gasFees: concat([toHex(1_000_000_000n, { size: 16 }), toHex(2_000_000_000n, { size: 16 })]),
  paymasterAndData: SPONSORED_DATA, signature: `0x${'ab'.repeat(65)}` });
const request = op => ({ method: 'eth_sendUserOperation', params: [op, NETWORK.entryPoint], bundler: true });
const validate = op => validateSend([op, NETWORK.entryPoint], manifest);
let instance = 0;
const freshRelay = async () => (await import(`../server/relay.mjs?recovery-test=${++instance}`)).relay;

function upstream({ failSend = false } = {}) {
  const sends = [];
  return { sends, fetcher: async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === 'eth_chainId') return Response.json({ result: toHex(NETWORK.chainId) });
    assert.equal(body.method, 'eth_sendUserOperation');
    sends.push(body.params[0]);
    if (failSend) throw new Error('Connection lost after forwarding');
    return Response.json({ result: toHex(sends.length, { size: 32 }) });
  } };
}

test('cancellation accepts only the two supported nonce keys in an owner operation', () => {
  for (const key of [0n, BigInt(session)]) {
    assert.equal(validate(operation(executeCall(NETWORK.entryPoint, cancel(key)))), account);
  }
  assert.equal(validate(operation(executeCall(session, revoke))), account);
  const cancellation = operation(executeCall(NETWORK.entryPoint, cancel(0n)));
  for (const op of [
    { ...cancellation, nonce: toHex(BigInt(session) << 64n) },
    { ...cancellation, nonce: '-1' },
    { ...cancellation, nonce: toHex(1n << 256n) },
    { ...cancellation, signature: `0x${'ab'.repeat(66)}` },
    { ...cancellation, callData: executeCall(NETWORK.entryPoint, cancel(1n)) },
    { ...cancellation, callData: executeCall(NETWORK.entryPoint, `${cancel(0n)}00`) },
    { ...cancellation, callData: executeBatch([{ target: NETWORK.entryPoint, data: cancel(0n) }]) },
    { ...cancellation, callData: executeBatch([{ target: room, data: register }, { target: NETWORK.entryPoint, data: cancel(0n) }]) },
    { ...cancellation, paymasterAndData: '0x' },
    { ...cancellation, paymasterAndData: `0x${'55'.repeat(20)}${SPONSORED_DATA.slice(42)}` },
    { ...cancellation, gasFees: concat([toHex(1n, { size: 16 }), toHex(45_000_000_000n, { size: 16 })]) },
    { ...cancellation, accountGasLimits: concat([toHex(6_000_000n, { size: 16 }), toHex(2_000_000n, { size: 16 })]) },
    { ...operation(executeCall(session, revoke)), nonce: toHex(BigInt(session) << 64n) },
    { ...operation(executeCall(session, revoke)), signature: `0x${'ab'.repeat(66)}` },
  ]) assert.throws(() => validate(op));
  const paidCall = encodeFunctionData({ abi: NexusAbi, functionName: 'execute', args: [toHex(0, { size: 32 }),
    encodePacked(['address', 'uint256', 'bytes'], [NETWORK.entryPoint, 1n, cancel(0n)])] });
  assert.throws(() => validate({ ...cancellation, callData: paidCall }), /Native value/);
});

test('ordinary account/global caps leave exactly bounded cancellation and revocation capacity', async () => {
  const relay = await freshRelay();
  const remote = upstream();
  const accounts = [account, toHex(105, { size: 20 }), toHex(106, { size: 20 })];
  for (const sender of accounts) {
    for (let count = 0; count < 6; count++) await relay(request(operation(undefined, sender)), manifest, remote.fetcher);
    await assert.rejects(relay(request(operation(undefined, sender)), manifest, remote.fetcher), /Local test broadcast limit/);
  }
  const unusedAccount = toHex(107, { size: 20 });
  await assert.rejects(relay(request(operation(undefined, unusedAccount)), manifest, remote.fetcher), /Local test broadcast limit/);
  assert.equal(remote.sends.length, 18);

  // Batching and trailing data must not borrow the dedicated allowance.
  for (const callData of [
    executeBatch([{ target: session, data: revoke }]),
    executeBatch([{ target: session, data: revoke }, { target: room, data: register }]),
    executeCall(session, `${revoke}00`),
  ]) await assert.rejects(relay(request(operation(callData)), manifest, remote.fetcher), /Local test broadcast limit/);
  assert.equal(remote.sends.length, 18);

  for (const sender of accounts) {
    await relay(request(operation(executeCall(NETWORK.entryPoint, cancel(BigInt(session))), sender)), manifest, remote.fetcher);
    await relay(request(operation(executeCall(session, revoke), sender)), manifest, remote.fetcher);
    await assert.rejects(relay(request(operation(executeCall(NETWORK.entryPoint, cancel(0n)), sender)), manifest, remote.fetcher), /Local recovery broadcast limit/);
  }
  await assert.rejects(relay(request(operation(executeCall(session, revoke), unusedAccount)), manifest, remote.fetcher), /Local recovery broadcast limit/);
  assert.equal(remote.sends.length, 24, '18 ordinary plus 6 recovery attempts is the process maximum');
});

test('uncertain recovery forwarding consumes the reserved attempts and never retries automatically', async () => {
  const relay = await freshRelay();
  const ordinary = upstream();
  // Routine owner revocations must not consume the emergency reserve.
  for (let count = 0; count < 6; count++)
    await relay(request(operation(executeCall(session, revoke))), manifest, ordinary.fetcher);
  assert.equal(ordinary.sends.length, 6);
  const remote = upstream({ failSend: true });
  const body = request(operation(executeCall(NETWORK.entryPoint, cancel(0n))));
  for (let count = 0; count < 2; count++) {
    await assert.rejects(relay(body, manifest, remote.fetcher),
      error => error.status === 503 && error.message.includes('T4 service is temporarily unavailable'));
    assert.equal(remote.sends.length, count + 1);
  }
  await assert.rejects(relay(body, manifest, remote.fetcher), /Local recovery broadcast limit/);
  assert.equal(remote.sends.length, 2);
});
