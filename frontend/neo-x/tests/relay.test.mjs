import test from 'node:test';
import assert from 'node:assert/strict';
import { concat, encodeFunctionData, encodePacked, parseAbi, toHex } from 'viem';
import { allowedLocalRequest, NETWORK, relay, validateSend } from '../server/relay.mjs';
import { executeBatch, executeCall, SPONSORED_DATA } from '../core/player-flow.mjs';
import { NexusAbi } from '../core/abis.mjs';

const room = '0x1111111111111111111111111111111111111111';
const session = '0x2222222222222222222222222222222222222222';
const account = '0x3333333333333333333333333333333333333333';
const factory = '0x4444444444444444444444444444444444444444';
const manifest = { contracts: { RoomVerifier: room, SmartSession: session, NexusAccountFactory: factory },
  verifierAbi: parseAbi(['function register()', 'function submitRoom(bytes)']) };
const register = encodeFunctionData({ abi: manifest.verifierAbi, functionName: 'register' });
const operation = () => ({ sender: account, nonce: '0x0', initCode: '0x',
  callData: executeCall(room, register),
  accountGasLimits: concat([toHex(3_000_000n, { size: 16 }), toHex(2_000_000n, { size: 16 })]),
  preVerificationGas: '0x30d40',
  gasFees: concat([toHex(1_000_000_000n, { size: 16 }), toHex(2_000_000_000n, { size: 16 })]),
  paymasterAndData: SPONSORED_DATA, signature: `0x${'ab'.repeat(65)}` });
const validate = op => validateSend([op, NETWORK.entryPoint], manifest);

test('relay is explicitly enabled for same-origin development on loopback only', () => {
  const env = { NODE_ENV: 'development', NEO_X_PLAYER_T4: '1' };
  const make = (url, origin) => new Request(url, { method: 'POST', headers: { origin } });
  assert.equal(allowedLocalRequest(make('http://127.0.0.1:3137/api', 'http://127.0.0.1:3137'), env), true);
  assert.equal(allowedLocalRequest(make('http://127.0.0.1:3137/api', 'https://attacker.invalid'), env), false);
  assert.equal(allowedLocalRequest(make('http://192.168.1.2:3137/api', 'http://192.168.1.2:3137'), env), false);
  assert.equal(allowedLocalRequest(make('http://127.0.0.1:3137/api', 'http://127.0.0.1:3137'), { ...env, NODE_ENV: 'production' }), false);
  assert.equal(allowedLocalRequest(make('http://127.0.0.1:3137/api', 'http://127.0.0.1:3137'), { NODE_ENV: 'development' }), false);
  assert.equal(allowedLocalRequest(new Request('http://localhost:3137/api', { method: 'POST',
    headers: { host: '127.0.0.1:3137', origin: 'http://127.0.0.1:3137' } }), env), true);
  assert.equal(allowedLocalRequest(new Request('http://localhost:3137/api', { method: 'POST',
    headers: { host: 'attacker.invalid:3137', origin: 'http://attacker.invalid:3137' } }), env), false);
});

test('fixed sponsor and zero-value room calls pass, including bounded batching', () => {
  assert.equal(validate(operation()), account);
  assert.equal(validate({ ...operation(), callData: executeBatch([{ target: room, data: register }, { target: room, data: register }]) }), account);
});

test('missing or alternative sponsorship, native transfers and delegation are rejected', () => {
  assert.throws(() => validate({ ...operation(), paymasterAndData: '0x' }), /GovPaymaster/);
  assert.throws(() => validate({ ...operation(), paymasterAndData: `0x${'55'.repeat(20)}${SPONSORED_DATA.slice(42)}` }), /GovPaymaster/);
  const paidCall = encodeFunctionData({ abi: NexusAbi, functionName: 'execute',
    args: [toHex(0, { size: 32 }), encodePacked(['address', 'uint256', 'bytes'], [room, 1n, register])] });
  assert.throws(() => validate({ ...operation(), callData: paidCall }), /Native value/);
  assert.throws(() => validate({ ...operation(), eip7702Auth: {} }), /delegation/);
});

test('arbitrary targets, factories, execution modes and excessive fees are rejected', () => {
  assert.throws(() => validate({ ...operation(), callData: executeCall(account, register) }), /target/);
  assert.throws(() => validate({ ...operation(), initCode: concat([account, '0x1234']) }), /factory/);
  const call = encodeFunctionData({ abi: NexusAbi, functionName: 'execute', args: [`0xff${'00'.repeat(31)}`, '0x'] });
  assert.throws(() => validate({ ...operation(), callData: call }), /execution mode/);
  assert.throws(() => validate({ ...operation(), gasFees: concat([toHex(1n, { size: 16 }), toHex(45_000_000_000n, { size: 16 })]) }), /Fee ceiling/);
});

test('relay refuses unsupported signing/transaction methods before touching the network', async () => {
  let calls = 0;
  for (const method of ['eth_sendTransaction', 'eth_sendRawTransaction', 'personal_sign', 'wallet_addEthereumChain']) {
    await assert.rejects(relay({ method, params: [], bundler: false }, manifest, () => { calls++; }), /unavailable/);
  }
  assert.equal(calls, 0);
});

test('a mainnet endpoint result stops the relay before the requested call', async () => {
  const methods = [];
  await assert.rejects(relay({ method: 'eth_blockNumber', params: [], bundler: false }, manifest, async (_url, request) => {
    methods.push(JSON.parse(request.body).method);
    return Response.json({ jsonrpc: '2.0', id: 1, result: '0xba93' });
  }), /chain mismatch/);
  assert.deepEqual(methods, ['eth_chainId']);
});
