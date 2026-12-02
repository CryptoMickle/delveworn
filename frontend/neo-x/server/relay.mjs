import { decodeAbiParameters, decodeFunctionData, encodeFunctionData, parseAbi, parseAbiParameters } from 'viem';
import manifestJson from '../config/manifest.json' with { type: 'json' };
import { randomUUID } from 'node:crypto';
import { RelayHttpError } from './public-store.mjs';
import { validatePublicOperation, validatePublicRead, verifyPublicAccount } from './public-operation.mjs';
import { NexusAbi, SmartSessionAbi } from '../core/abis.mjs';

export const NETWORK = Object.freeze({
  chainId: 12227332,
  rpc: 'https://neoxt4seed1.ngd.network',
  bundler: 'https://neoxt4bundler.banelabs.org',
  entryPoint: '0x433709009B8330FDa32311DF1C2AFA402eD8D009',
  paymaster: '0x121200000000000000000000000000000000000a',
});
const readMethods = new Set(['eth_chainId', 'eth_getCode', 'eth_getBalance', 'eth_call',
  'eth_getBlockByNumber', 'eth_getTransactionReceipt', 'eth_getTransactionByHash',
  'eth_getTransactionCount', 'eth_maxPriorityFeePerGas', 'eth_blockNumber']);
const bundlerMethods = new Set(['eth_chainId', 'eth_supportedEntryPoints',
  'eth_estimateUserOperationGas', 'eth_sendUserOperation', 'eth_getUserOperationReceipt']);
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
const hex = value => typeof value === 'string' && /^0x[0-9a-fA-F]*$/.test(value);
const assert = (condition, message) => { if (!condition) throw new Error(message); };
let nextCallAt = 0;
let queueDepth = 0;
let checkedUntil = 0;
const sendCounts = new Map();
let totalSends = 0;
// Recovery has its own small allowance so ordinary local-test traffic cannot
// consume the two attempts needed to cancel a nonce and revoke its session.
const recoverySendCounts = new Map();
let totalRecoverySends = 0;
const cancellationAbi = parseAbi(['function incrementNonce(uint192 key)']);
const singleCallMode = '0x' + '00'.repeat(32);

export function allowedLocalRequest(request, env = process.env) {
  const url = new URL(request.url);
  if (env.NODE_ENV !== 'development' || env.NEO_X_PLAYER_T4 !== '1') return false;
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) return false;
  // Next's dev server normalizes request.url to localhost even when the browser
  // addressed 127.0.0.1. The HTTP Host must itself remain loopback, same port.
  const authority = request.headers.get('host') ?? url.host;
  let target;
  try { target = new URL(`${url.protocol}//${authority}`); } catch { return false; }
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) || target.port !== url.port) return false;
  const origin = request.headers.get('origin');
  return request.method === 'GET' || origin === target.origin;
}

export async function loadManifest() {
  const result = manifestJson;
  assert(result.chainId === NETWORK.chainId, 'T4 configuration required');
  return result;
}

/** All player transactions are zero-value game calls using the fixed sponsor. */
function inspectSend(params, manifest) {
  assert(Array.isArray(params) && params.length === 2 && same(params[1], NETWORK.entryPoint), 'Unexpected EntryPoint');
  const op = params[0];
  assert(op && /^0x[0-9a-fA-F]{40}$/.test(op.sender), 'Invalid account');
  assert(!op.eip7702Auth && !op.authorization, 'Player EOA delegation is unavailable');
  assert(hex(op.paymasterAndData) && op.paymasterAndData.length === 106 &&
    same(op.paymasterAndData.slice(0, 42), NETWORK.paymaster), 'GovPaymaster required');
  assert(hex(op.signature) && op.signature.length >= 132, 'Signed operation required');
  assert(/^0x[0-9a-fA-F]{1,64}$/.test(op.nonce), 'Invalid operation nonce');
  const ownerOperation = (BigInt(op.nonce) >> 64n) === 0n && op.signature.length === 132;
  assert(/^0x[0-9a-fA-F]{64}$/.test(op.accountGasLimits), 'Invalid gas bounds');
  assert(/^0x[0-9a-fA-F]{64}$/.test(op.gasFees), 'Invalid fee bounds');
  const pair = x => [BigInt('0x' + x.slice(2, 34)), BigInt('0x' + x.slice(34, 66))];
  const [verify, call] = pair(op.accountGasLimits);
  const [tip, fee] = pair(op.gasFees);
  const prefund = BigInt(op.preVerificationGas);
  const pmGas = BigInt('0x' + op.paymasterAndData.slice(42, 74));
  const postGas = BigInt('0x' + op.paymasterAndData.slice(74, 106));
  assert(verify > 0n && call > 0n && prefund > 0n && verify + call + prefund + pmGas + postGas <= 6_000_000n, 'Gas ceiling exceeded');
  assert(tip > 0n && tip <= 24_000_000_000n && fee >= tip && fee <= 44_000_000_000n, 'Fee ceiling exceeded');
  const decoded = decodeFunctionData({ abi: NexusAbi, data: op.callData });
  assert(decoded.functionName === 'execute', 'Unexpected account call');
  const [mode, payload] = decoded.args;
  let calls;
  if (mode === singleCallMode) {
    assert(payload.length >= 106, 'Truncated call');
    calls = [{ target: payload.slice(0, 42), value: BigInt('0x' + payload.slice(42, 106)), callData: '0x' + payload.slice(106) }];
  } else {
    assert(mode === '0x01' + '00'.repeat(31), 'Unexpected execution mode');
    [calls] = decodeAbiParameters(parseAbiParameters('(address target,uint256 value,bytes callData)[]'), payload);
  }
  assert(calls.length >= 1 && calls.length <= 2, 'Unexpected call count');
  let recovery = false;
  for (const item of calls) {
    assert(item.value === 0n, 'Native value transfers unavailable');
    if (same(item.target, manifest.contracts.RoomVerifier)) {
      const call = decodeFunctionData({ abi: manifest.verifierAbi, data: item.callData });
      assert(['register', 'submitRoom'].includes(call.functionName), 'Unexpected game call');
    } else if (same(item.target, manifest.contracts.SmartSession)) {
      const call = decodeFunctionData({ abi: SmartSessionAbi, data: item.callData });
      assert(['enableSessions', 'removeSession'].includes(call.functionName), 'Unexpected session call');
      if (call.functionName === 'removeSession') {
        assert(ownerOperation, 'Owner nonce lane and signature required for revocation');
        recovery = mode === singleCallMode && calls.length === 1 && same(item.callData,
          encodeFunctionData({ abi: SmartSessionAbi, functionName: 'removeSession', args: call.args }));
      }
    } else if (same(item.target, NETWORK.entryPoint)) {
      assert(mode === singleCallMode && calls.length === 1, 'Cancellation must be a single call');
      assert(ownerOperation, 'Owner nonce lane and signature required for cancellation');
      const call = decodeFunctionData({ abi: cancellationAbi, data: item.callData });
      assert(call.functionName === 'incrementNonce' &&
        (call.args[0] === 0n || call.args[0] === BigInt(manifest.contracts.SmartSession)), 'Unexpected cancellation nonce key');
      assert(same(item.callData, encodeFunctionData({ abi: cancellationAbi,
        functionName: 'incrementNonce', args: call.args })), 'Noncanonical cancellation call');
      recovery = true;
    } else {
      assert(false, 'Unexpected call target');
    }
  }
  if (op.initCode !== '0x') {
    assert(hex(op.initCode) && same(op.initCode.slice(0, 42), manifest.contracts.NexusAccountFactory), 'Unexpected account factory');
  }
  return { account: op.sender.toLowerCase(), recovery };
}

export function validateSend(params, manifest) {
  return inspectSend(params, manifest).account;
}

async function upstream(method, params, bundler, fetcher, store, requestId, send) {
  if (store) {
    await store.pace(requestId);
    // Consume immediately before forwarding. An uncertain result keeps the charge.
    if (send) await store.consume(send.account, send.recovery);
  } else {
    const waitUntil = Math.max(Date.now(), nextCallAt);
    nextCallAt = waitUntil + 800;
    await new Promise(resolve => setTimeout(resolve, Math.max(0, waitUntil - Date.now())));
  }
  const unavailable = () => new RelayHttpError(503, 'T4 service is temporarily unavailable. Please try again later.');
  let response, answer;
  try {
    response = await fetcher(bundler ? NETWORK.bundler : NETWORK.rpc, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: AbortSignal.timeout(25000), cache: 'no-store', redirect: 'error',
    });
    if (!response.ok && response.status !== 400) throw unavailable();
    answer = await response.json();
  } catch { throw unavailable(); }
  // Some providers return a well-formed JSON-RPC rejection with HTTP 400.
  // Preserve its code and data so the player can reconcile a rejected action.
  if (answer?.error && Number.isInteger(answer.error.code) && typeof answer.error.message === 'string')
    return { error: { code: answer.error.code, message: answer.error.message.slice(0, 2000), data: answer.error.data } };
  if (!response.ok || !answer || typeof answer !== 'object' || !Object.hasOwn(answer, 'result')) throw unavailable();
  return { result: answer.result };
}

export async function relay(body, manifest, fetcher = fetch, store = null) {
  assert(body && typeof body === 'object' && !Array.isArray(body), 'Invalid request');
  const { method, params, bundler } = body;
  assert(typeof bundler === 'boolean' && Array.isArray(params), 'Invalid request fields');
  assert((bundler ? bundlerMethods : readMethods).has(method), 'RPC method unavailable');
  const send = method === 'eth_sendUserOperation' ? inspectSend(params, manifest) : null;
  let initOwner = null;
  if (store) {
    if (send) initOwner = validatePublicOperation(params[0], manifest);
    else validatePublicRead(method, params, bundler, manifest);
  } else {
    assert(queueDepth < 8, 'T4 relay busy; wait before checking again');
  }
  if (send && !store) {
    const { account, recovery } = send;
    const ordinaryAvailable = (sendCounts.get(account) ?? 0) < 6 && totalSends < 18;
    // An uncertain response still consumes one attempt. Never resend automatically.
    // Routine revocations use ordinary capacity first and preserve the reserve.
    // This is bounded local headroom, not a guarantee of sponsor/admission access.
    if (recovery && !ordinaryAvailable) {
      assert((recoverySendCounts.get(account) ?? 0) < 2 && totalRecoverySends < 6, 'Local recovery broadcast limit reached');
      recoverySendCounts.set(account, (recoverySendCounts.get(account) ?? 0) + 1); totalRecoverySends++;
    } else {
      assert(ordinaryAvailable, 'Local test broadcast limit reached');
      sendCounts.set(account, (sendCounts.get(account) ?? 0) + 1); totalSends++;
    }
  }
  const requestId = store ? randomUUID() : null;
  if (store) await store.enter(requestId);
  else queueDepth++;
  try {
    if (Date.now() > checkedUntil) {
      for (const target of [false, true]) {
        const answer = await upstream('eth_chainId', [], target, fetcher, store, requestId);
        assert(answer.result && Number(answer.result) === NETWORK.chainId, 'T4 endpoint chain mismatch');
      }
      checkedUntil = Date.now() + 60000;
    }
    if (store && send) {
      await verifyPublicAccount(params[0], manifest, initOwner,
        (readMethod, args) => upstream(readMethod, args, false, fetcher, store, requestId));
    }
    return await upstream(method, params, bundler, fetcher, store, requestId, send);
  } finally {
    // A lost cleanup response must not turn a confirmed send into a retry. The
    // shared lease is time-bounded if this instance or storage disappears.
    if (store) await store.leave(requestId).catch(() => {});
    else queueDepth--;
  }
}
