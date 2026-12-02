/**
 * T4-only experimental player transport. No Node imports, relay-held player key,
 * eth_sendTransaction, self-funded fallback, mainnet path, or automatic send retry.
 * The caller supplies a narrow relay request(method, params, bundler) function.
 */
import {
  concat, decodeEventLog, decodeFunctionData, decodeFunctionResult, encodeAbiParameters,
  encodeFunctionData, encodePacked, getAddress, isAddress, keccak256, pad, parseAbi,
  parseAbiParameters, recoverMessageAddress, toFunctionSelector, toHex, zeroAddress,
} from 'viem';
import { entryPoint09Abi, getUserOperationHash, toUserOperation } from 'viem/account-abstraction';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import {
  NexusAbi, NexusBootstrapAbi, NexusAccountFactoryAbi, K1MeeValidatorAbi, SmartSessionAbi,
} from './abis.mjs';

export const T4 = Object.freeze({
  chainId: 12227332,
  rpc: 'https://neoxt4seed1.ngd.network',
  bundler: 'https://neoxt4bundler.banelabs.org',
  entryPoint: '0x433709009B8330FDa32311DF1C2AFA402eD8D009',
  paymaster: '0x121200000000000000000000000000000000000a',
  explorer: 'https://xt4scan.ngd.network',
});
export const SESSION_SECONDS = 7200;
export const JOURNAL_VERSION = 1;
export const SPONSORED_DATA = encodePacked(['address', 'uint128', 'uint128'], [T4.paymaster, 100000n, 0n]);
const MAX_FEE = 44_000_000_000n;
const MAX_TIP = 24_000_000_000n;
const MAX_GAS = 6_000_000n;
const HASH = /^0x[0-9a-fA-F]{64}$/;
const addressEqual = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
const stringify = value => JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v);
const invariant = (condition, code) => { if (!condition) throw new FlowError(code); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export class FlowError extends Error {
  constructor(code, details) {
    super(code); this.name = 'FlowError'; this.code = code; if (details) this.details = details;
  }
}

export function packRequest(op) {
  return { ...op, nonce: toHex(op.nonce), preVerificationGas: toHex(op.preVerificationGas) };
}

export function accountInitialization(owner, contracts) {
  invariant(isAddress(owner), 'INVALID_OWNER');
  const bootstrap = encodeFunctionData({ abi: NexusBootstrapAbi,
    functionName: 'initNexusWithDefaultValidatorAndOtherModules',
    args: [owner, [{ module: contracts.SmartSession, data: '0x' }], [],
      { module: zeroAddress, data: '0x' }, [], []] });
  const initData = encodeAbiParameters(parseAbiParameters('address,bytes'), [contracts.NexusBootstrap, bootstrap]);
  // Stable across refresh, separated by owner and verifier so this isolated demo
  // never takes over an existing game account from another deployment.
  const salt = keccak256(encodeAbiParameters(parseAbiParameters('string,uint256,address,address'),
    ['Delveworn.T4.PlayerFlow.2026-10-21.v1', BigInt(T4.chainId), owner, contracts.RoomVerifier]));
  const initCode = concat([contracts.NexusAccountFactory, encodeFunctionData({ abi: NexusAccountFactoryAbi,
    functionName: 'createAccount', args: [initData, salt] })]);
  return { initData, salt, initCode };
}

export function executeCall(target, data) {
  invariant(isAddress(target) && /^0x[0-9a-fA-F]*$/.test(data), 'INVALID_CALL');
  return encodeFunctionData({ abi: NexusAbi, functionName: 'execute',
    args: [toHex(0, { size: 32 }), encodePacked(['address', 'uint256', 'bytes'], [target, 0n, data])] });
}

export function executeBatch(calls) {
  invariant(calls.length > 0 && calls.length <= 2, 'INVALID_BATCH');
  // ERC-7579: CALLTYPE_BATCH = first byte 0x01, EXECTYPE_DEFAULT = 0x00.
  const mode = `0x01${'00'.repeat(31)}`;
  return encodeFunctionData({ abi: NexusAbi, functionName: 'execute', args: [mode,
    encodeAbiParameters(parseAbiParameters('(address target,uint256 value,bytes callData)[]'),
      [calls.map(({ target, data }) => ({ target, value: 0n, callData: data }))])] });
}

export function buildSession({ account, signer, contracts, verifierAbi, now, validUntil }) {
  now = BigInt(now); validUntil = BigInt(validUntil);
  invariant(isAddress(account) && isAddress(signer), 'INVALID_SESSION_ACCOUNT');
  invariant(validUntil > now && validUntil <= now + BigInt(SESSION_SECONDS), 'INVALID_SESSION_EXPIRY');
  const blank = { condition: 0, offset: 0n, isLimited: false, ref: toHex(0, { size: 32 }), usage: { limit: 0n, used: 0n } };
  const rules = [
    { ...blank, offset: 0n, ref: pad(account, { size: 32 }) },
    { ...blank, offset: 32n, ref: toHex(T4.chainId, { size: 32 }) },
    { ...blank, offset: 64n, ref: pad(contracts.RoomVerifier, { size: 32 }) },
    { ...blank, offset: 96n, ref: toHex(1, { size: 32 }) },
    ...Array.from({ length: 12 }, () => ({ ...blank })),
  ];
  const actionPolicy = encodeAbiParameters(parseAbiParameters('(uint256 valueLimitPerUse,(uint256 length,(uint8 condition,uint64 offset,bool isLimited,bytes32 ref,(uint256 limit,uint256 used) usage)[16] rules) paramRules)'),
    [{ valueLimitPerUse: 0n, paramRules: { length: 4n, rules } }]);
  const submit = verifierAbi.find(x => x.type === 'function' && x.name === 'submitRoom');
  invariant(submit, 'MISSING_ROOM_ABI');
  return {
    sessionValidator: contracts.K1MeeValidator,
    sessionValidatorInitData: signer,
    salt: keccak256(encodeAbiParameters(parseAbiParameters('string,address,uint48'),
      ['Delveworn.T4.PlayerSession.v1', signer, Number(validUntil)])),
    userOpPolicies: [
      { policy: contracts.TimeFramePolicy, initData: encodePacked(['uint48', 'uint48'], [Number(validUntil), Number(now - 1n)]) },
      { policy: contracts.MandatoryPaymasterPolicy, initData: '0x' },
    ],
    erc7739Policies: { allowedERC7739Content: [], erc1271Policies: [] },
    actions: [{ actionTargetSelector: toFunctionSelector(submit), actionTarget: contracts.RoomVerifier,
      actionPolicies: [{ policy: contracts.UniActionPolicy, initData: actionPolicy }] }],
    permitERC4337Paymaster: true,
  };
}

export function validateManifest(manifest) {
  invariant(manifest?.chainId === T4.chainId, 'T4_ONLY');
  invariant(Array.isArray(manifest.verifierAbi), 'MISSING_VERIFIER_ABI');
  for (const name of ['Nexus', 'NexusAccountFactory', 'NexusBootstrap', 'K1MeeValidator',
    'SmartSession', 'UniActionPolicy', 'TimeFramePolicy', 'MandatoryPaymasterPolicy', 'RoomVerifier']) {
    invariant(isAddress(manifest.contracts?.[name]) && !addressEqual(manifest.contracts[name], zeroAddress), `INVALID_CONTRACT_${name}`);
    invariant(HASH.test(manifest.runtimeHashes?.[name]), `MISSING_RUNTIME_HASH_${name}`);
  }
  return manifest;
}

/** Verify the actual receipt + actual EntryPoint calldata, never just a bundler's success flag. */
export function validateOperationReceipt(row, receipt, transaction) {
  invariant(receipt?.status === '0x1' || receipt?.status === 1, 'TRANSACTION_FAILED');
  invariant(typeof receipt.blockNumber === 'string' && /^0x(?:0|[1-9a-fA-F][0-9a-fA-F]*)$/.test(receipt.blockNumber), 'INVALID_RECEIPT_BLOCK');
  invariant(addressEqual(receipt.to, T4.entryPoint), 'WRONG_RECEIPT_DESTINATION');
  invariant(addressEqual(transaction?.to, T4.entryPoint), 'WRONG_TRANSACTION_DESTINATION');
  invariant(receipt.transactionHash === transaction.hash, 'TRANSACTION_HASH_MISMATCH');
  const events = (receipt.logs ?? []).filter(l => addressEqual(l.address, T4.entryPoint)).flatMap(l => {
    try { return [decodeEventLog({ abi: entryPoint09Abi, topics: l.topics, data: l.data })]; } catch { return []; }
  }).filter(e => e.eventName === 'UserOperationEvent' && e.args.userOpHash === row.hash);
  invariant(events.length === 1, 'CANONICAL_OPERATION_EVENT_MISSING');
  const event = events[0].args;
  invariant(addressEqual(event.sender, row.account) && event.nonce === BigInt(row.nonce), 'RECEIPT_ACCOUNT_MISMATCH');
  invariant(addressEqual(event.paymaster, T4.paymaster), 'UNEXPECTED_PAYER');
  const decoded = decodeFunctionData({ abi: entryPoint09Abi, data: transaction.input });
  invariant(decoded.functionName === 'handleOps', 'UNEXPECTED_ENTRYPOINT_METHOD');
  const matching = decoded.args[0].filter(op => addressEqual(op.sender, row.account) && op.nonce === BigInt(row.nonce));
  invariant(matching.length === 1, 'OPERATION_CALLDATA_MISSING');
  const op = matching[0];
  invariant(keccak256(op.callData) === row.callDataHash && keccak256(op.initCode) === row.initCodeHash, 'OPERATION_PAYLOAD_MISMATCH');
  invariant(op.paymasterAndData === SPONSORED_DATA, 'UNEXPECTED_SPONSOR_DATA');
  const calculated = getUserOperationHash({ chainId: T4.chainId, entryPointAddress: T4.entryPoint,
    entryPointVersion: '0.9', userOperation: toUserOperation(op) });
  invariant(calculated === row.hash, 'OPERATION_HASH_MISMATCH');
  return { event, op, executionSucceeded: event.success === true };
}

/**
 * storage is a Web Storage-compatible adapter. It contains public session data
 * and pending hashes only, never keys or signatures. A failed durable write
 * aborts before any send. The UI may use sessionStorage to isolate browser tabs.
 */
export function createPlayerFlow({ request: transportRequest, provider, manifest, storage, onEvent = () => {},
  receiptTimeoutMs = 120000, pollIntervalMs = 4000 }) {
  validateManifest(manifest);
  invariant(typeof transportRequest === 'function' && typeof provider?.request === 'function', 'MISSING_TRANSPORT');
  invariant(storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function', 'PERSISTENCE_REQUIRED');
  const C = manifest.contracts;
  const roomAbi = manifest.verifierAbi;
  let owner = null, account = null, initialization = null, journal = null, room = null;
  let sessionSigner = null, busy = false, chainNow = null, detached = false;
  let infrastructureChecked = false;
  let initialAccountApproval = null;
  let generation = 0, activeGeneration = 0, destroyed = false;
  const current = () => !destroyed && !detached && activeGeneration === generation;
  const assertCurrent = () => invariant(current(), destroyed ? 'FLOW_DESTROYED_RECONNECT' : 'WALLET_CHANGED_RECONNECT');
  // Every read must finish in the same wallet/lifecycle generation. Broadcasts
  // use the raw transport below: once invoked, their outcome may be uncertain.
  const request = async (...args) => {
    assertCurrent();
    const result = await transportRequest(...args);
    assertCurrent();
    return result;
  };
  const safeEmit = event => { try { onEvent(event); } catch { /* UI must not change send semantics. */ } };
  const storageKey = () => `delveworn:t4-player-v1:${C.RoomVerifier.toLowerCase()}:${owner.toLowerCase()}`;
  const persist = () => {
    try { storage.setItem(storageKey(), stringify(journal)); }
    catch { throw new FlowError('CANNOT_SAVE_OPERATION_JOURNAL'); }
  };
  const read = async (address, abi, functionName, args = [], block = 'latest') => decodeFunctionResult({ abi, functionName,
    data: await request('eth_call', [{ to: address, data: encodeFunctionData({ abi, functionName, args }) }, block], false) });
  const readRoom = async (block = 'latest') => read(C.RoomVerifier, roomAbi, 'getRoom', [account], block);
  const getSnapshot = () => ({
    chainId: T4.chainId, owner, account, room, busy, detached,
    session: journal?.session ? { permissionId: journal.session.permissionId, signer: journal.session.signer,
      validUntil: journal.session.validUntil, enabled: journal.session.enabled,
      signerAvailable: Boolean(sessionSigner) && !detached,
      expired: chainNow !== null && BigInt(journal.session.validUntil) <= chainNow } : null,
    pending: journal?.pending ?? null,
    recoveryPending: journal?.recoveryPending ?? null,
    resolvedOperations: journal?.resolvedOperations ?? [],
    receipts: journal?.receipts ?? [],
  });
  const snapshotEvent = () => safeEmit({ type: 'state', state: getSnapshot() });
  const ensureWallet = async () => {
    assertCurrent();
    const chain = Number(await provider.request({ method: 'eth_chainId' }));
    assertCurrent();
    invariant(chain === T4.chainId, 'WALLET_WRONG_NETWORK');
    const accounts = await provider.request({ method: 'eth_accounts' });
    assertCurrent();
    invariant(accounts?.some(a => addressEqual(a, owner)), 'WALLET_ACCOUNT_CHANGED');
  };
  const ensureNetwork = async () => {
    invariant(Number(await request('eth_chainId', [], false)) === T4.chainId, 'RPC_WRONG_NETWORK');
    invariant(Number(await request('eth_chainId', [], true)) === T4.chainId, 'BUNDLER_WRONG_NETWORK');
  };
  const refresh = async () => {
    invariant(account, 'CONNECT_FIRST');
    const block = await request('eth_getBlockByNumber', ['latest', false], false);
    chainNow = BigInt(block.timestamp);
    room = await readRoom();
    if (journal.session) {
      journal.session.enabled = await read(C.SmartSession, SmartSessionAbi, 'isPermissionEnabled', [journal.session.permissionId, account]);
      if (journal.session.enabled) {
        const id = await read(C.SmartSession, SmartSessionAbi, 'getPermissionId', [journal.session.definition]);
        invariant(id === journal.session.permissionId, 'SESSION_JOURNAL_MISMATCH');
        invariant(await read(C.SmartSession, SmartSessionAbi, 'areUserOpPoliciesEnabled', [account, id, journal.session.definition.userOpPolicies]), 'MANDATORY_POLICIES_MISSING');
        invariant(await read(C.SmartSession, SmartSessionAbi, 'areActionsEnabled', [account, id, journal.session.definition.actions]), 'SCOPED_ACTIONS_MISSING');
      }
      persist();
    }
    snapshotEvent(); return getSnapshot();
  };
  const exclusive = async (fn, reconnect = false) => {
    invariant(!busy, 'OPERATION_IN_PROGRESS');
    invariant(!destroyed, 'FLOW_DESTROYED_RECONNECT');
    if (reconnect) detached = false;
    activeGeneration = generation;
    assertCurrent();
    busy = true; snapshotEvent();
    try { assertCurrent(); return await fn(); }
    finally {
      if (reconnect) initialAccountApproval = null;
      busy = false; snapshotEvent();
    }
  };
  const walletChanged = () => { generation++; detached = true; sessionSigner = null; snapshotEvent(); };
  const accountsChanged = accounts => {
    const first = Array.isArray(accounts) ? accounts[0] : null;
    // A first-time account grant can announce the selected account before or
    // after eth_requestAccounts resolves. Only this read-only connect is exempt.
    if (initialAccountApproval && !detached && typeof first === 'string' && isAddress(first) &&
        (!initialAccountApproval.address || addressEqual(first, initialAccountApproval.address))) {
      initialAccountApproval.address = first;
      return;
    }
    walletChanged();
  };
  provider.on?.('accountsChanged', accountsChanged);
  provider.on?.('chainChanged', walletChanged);
  provider.on?.('disconnect', walletChanged);

  async function verifyInfrastructure() {
    await ensureNetwork();
    const entries = await request('eth_supportedEntryPoints', [], true);
    invariant(entries.some(x => addressEqual(x, T4.entryPoint)), 'ENTRYPOINT_UNSUPPORTED');
    for (const [name, address] of Object.entries(C)) {
      if (!manifest.runtimeHashes[name]) continue;
      const code = await request('eth_getCode', [address, 'latest'], false);
      invariant(code !== '0x' && keccak256(code) === manifest.runtimeHashes[name], `CODE_MISMATCH_${name}`);
    }
    invariant(addressEqual(await read(C.Nexus, NexusAbi, 'entryPoint'), T4.entryPoint), 'NEXUS_ENTRYPOINT_MISMATCH');
    invariant(addressEqual(await read(C.NexusAccountFactory, NexusAccountFactoryAbi, 'ACCOUNT_IMPLEMENTATION'), C.Nexus), 'FACTORY_IMPLEMENTATION_MISMATCH');
    const policyAbi = parseAbi(['function SMART_SESSION() view returns (address)', 'function GOV_PAYMASTER() view returns (address)']);
    invariant(addressEqual(await read(C.MandatoryPaymasterPolicy, policyAbi, 'SMART_SESSION'), C.SmartSession), 'POLICY_SESSION_MISMATCH');
    invariant(addressEqual(await read(C.MandatoryPaymasterPolicy, policyAbi, 'GOV_PAYMASTER'), T4.paymaster), 'POLICY_SPONSOR_MISMATCH');
    infrastructureChecked = true;
  }

  async function connect() {
    return exclusive(async () => {
      if (!owner) initialAccountApproval = { address: null };
      const addresses = await provider.request({ method: 'eth_requestAccounts' });
      assertCurrent();
      invariant(addresses?.length && isAddress(addresses[0]), 'NO_WALLET_ACCOUNT');
      if (initialAccountApproval) {
        if (initialAccountApproval.address && !addressEqual(initialAccountApproval.address, addresses[0])) walletChanged();
        assertCurrent();
        initialAccountApproval.address = addresses[0];
      }
      owner = getAddress(addresses[0]); detached = false; sessionSigner = null;
      await ensureWallet();
      await verifyInfrastructure();
      initialization = accountInitialization(owner, C);
      account = await read(C.NexusAccountFactory, NexusAccountFactoryAbi, 'computeAccountAddress', [initialization.initData, initialization.salt]);
      const code = await request('eth_getCode', [account, 'latest'], false);
      if (code !== '0x') invariant(addressEqual(await read(C.K1MeeValidator, K1MeeValidatorAbi, 'smartAccountOwners', [account]), owner), 'ACCOUNT_OWNER_MISMATCH');
      let saved;
      try { saved = storage.getItem(storageKey()); }
      catch { throw new FlowError('CANNOT_READ_OPERATION_JOURNAL'); }
      try { journal = saved ? JSON.parse(saved) : null; }
      catch { throw new FlowError('INVALID_OPERATION_JOURNAL'); }
      if (journal) {
        invariant(journal.version === JOURNAL_VERSION && journal.chainId === T4.chainId &&
          addressEqual(journal.owner, owner) && addressEqual(journal.account, account) &&
          addressEqual(journal.verifier, C.RoomVerifier) && Array.isArray(journal.receipts), 'INVALID_OPERATION_JOURNAL');
        for (const row of [journal.pending, journal.recoveryPending].filter(Boolean)) {
          invariant(HASH.test(row.hash) && addressEqual(row.account, account) &&
            /^\d+$/.test(row.nonce) && HASH.test(row.callDataHash) && HASH.test(row.initCodeHash), 'INVALID_PENDING_OPERATION');
          const lane = BigInt(row.nonce) >> 64n;
          invariant(row.kind === 'submit-room' ? lane === BigInt(C.SmartSession) :
            ['enable-session', 'revoke-session', 'cancel-pending'].includes(row.kind) && lane === 0n, 'INVALID_PENDING_NONCE_LANE');
        }
        invariant(!journal.recoveryPending || (journal.pending && journal.recoveryPending.kind === 'cancel-pending' &&
          journal.recoveryPending.cancelsHash === journal.pending.hash), 'INVALID_RECOVERY_OPERATION');
        journal.recoveryPending ??= null;
        journal.resolvedOperations ??= [];
        invariant(Array.isArray(journal.resolvedOperations), 'INVALID_OPERATION_JOURNAL');
      } else journal = { version: JOURNAL_VERSION, chainId: T4.chainId, owner, account, verifier: C.RoomVerifier,
        session: null, pending: null, recoveryPending: null, resolvedOperations: [], receipts: [] };
      persist();
      await refresh();
      return getSnapshot();
    }, true);
  }

  async function feeQuote() {
    const block = await request('eth_getBlockByNumber', ['latest', false], false);
    const tip = BigInt(await request('eth_maxPriorityFeePerGas', [], false)) * 11n / 10n;
    const maxFee = BigInt(block.baseFeePerGas) + tip;
    invariant(tip > 0n && tip <= MAX_TIP && maxFee > 0n && maxFee <= MAX_FEE, 'FEE_CAP_EXCEEDED');
    return { tip, maxFee };
  }

  async function makeOperation(callData, kind, useSession, recoveryOf = null) {
    invariant(infrastructureChecked && account, 'CONNECT_FIRST');
    invariant(!journal.recoveryPending, 'UNRESOLVED_RECOVERY_CHECK_STATUS');
    invariant(recoveryOf ? kind === 'cancel-pending' && !useSession && journal.pending === recoveryOf : !journal.pending,
      'UNRESOLVED_OPERATION_CHECK_STATUS');
    await ensureWallet(); await ensureNetwork();
    const nonce = await read(T4.entryPoint, entryPoint09Abi, 'getNonce', [account, useSession ? BigInt(C.SmartSession) : 0n]);
    const fee = await feeQuote();
    const undeployed = (await request('eth_getCode', [account, 'latest'], false)) === '0x';
    invariant(!useSession || !undeployed, 'SESSION_ACCOUNT_NOT_DEPLOYED');
    const op = { sender: account, nonce, initCode: undeployed ? initialization.initCode : '0x', callData,
      accountGasLimits: concat([toHex(3_000_000n, { size: 16 }), toHex(2_000_000n, { size: 16 })]),
      preVerificationGas: 200_000n, gasFees: concat([toHex(fee.tip, { size: 16 }), toHex(fee.maxFee, { size: 16 })]),
      paymasterAndData: SPONSORED_DATA, signature: '0x' };
    const reserve = 5_300_000n * fee.maxFee;
    invariant(5_300_000n <= MAX_GAS, 'OPERATION_GAS_CAP_EXCEEDED');
    const sponsorDeposit = await read(T4.entryPoint, entryPoint09Abi, 'balanceOf', [T4.paymaster]);
    invariant(sponsorDeposit >= reserve, 'SPONSOR_UNAVAILABLE_NO_PLAYER_CHARGE');
    const expectedHash = getUserOperationHash({ chainId: T4.chainId, entryPointAddress: T4.entryPoint,
      entryPointVersion: '0.9', userOperation: toUserOperation(op) });
    const chainHash = await read(T4.entryPoint, entryPoint09Abi, 'getUserOpHash', [op]);
    invariant(chainHash === expectedHash, 'ENTRYPOINT_HASH_MISMATCH');
    if (useSession) {
      invariant(sessionSigner && journal.session?.enabled, 'SESSION_REQUIRES_OWNER_APPROVAL');
      const now = BigInt((await request('eth_getBlockByNumber', ['latest', false], false)).timestamp);
      invariant(now + 60n < BigInt(journal.session.validUntil), 'SESSION_EXPIRED_RENEW_REQUIRED');
      op.signature = concat(['0x00', journal.session.permissionId, await sessionSigner.sign({ hash: expectedHash })]);
    } else {
      safeEmit({ type: 'wallet-signature', kind, account, hash: expectedHash });
      assertCurrent();
      op.signature = await provider.request({ method: 'personal_sign', params: [expectedHash, owner] });
      assertCurrent();
      invariant(/^0x[0-9a-fA-F]{130}$/.test(op.signature), 'INVALID_OWNER_SIGNATURE');
      const recovered = await recoverMessageAddress({ message: { raw: expectedHash }, signature: op.signature });
      invariant(addressEqual(recovered, owner), 'OWNER_SIGNATURE_MISMATCH');
    }
    await ensureWallet();
    return { op, expectedHash, reserve };
  }

  function archiveConsumed(row, slot, observedNonce, block, recoveryTransactionHash) {
    invariant(observedNonce > BigInt(row.nonce), 'PENDING_NONCE_NOT_CONSUMED');
    invariant(journal[slot]?.hash === row.hash, 'PENDING_OPERATION_CHANGED');
    // A consumed nonce prevents future admission. It does NOT prove whether the
    // old game action executed, including within the cancellation's own bundle.
    const resolved = { ...row, status: 'nonce-consumed', observedNonce: observedNonce.toString(),
      observedBlock: block, ...(recoveryTransactionHash ? { recoveryTransactionHash } : {}) };
    journal[slot] = null; journal.resolvedOperations.push(resolved);
    return resolved;
  }

  const pendingNonce = (row, block = 'latest') => read(T4.entryPoint, entryPoint09Abi, 'getNonce',
    [account, BigInt(row.nonce) >> 64n], block);

  async function inspectReceipt(row, bundlerResult, slot = 'pending') {
    const hash = bundlerResult?.receipt?.transactionHash;
    if (!hash) return null;
    invariant(HASH.test(hash), 'INVALID_TRANSACTION_HASH');
    const receipt = await request('eth_getTransactionReceipt', [hash], false);
    if (!receipt) return null;
    const transaction = await request('eth_getTransactionByHash', [hash], false);
    const result = validateOperationReceipt(row, receipt, transaction);
    const native = BigInt(await request('eth_getBalance', [account, receipt.blockNumber], false));
    const deposit = await read(T4.entryPoint, entryPoint09Abi, 'balanceOf', [account], receipt.blockNumber);
    const verified = { ...row, status: result.executionSucceeded ? 'confirmed' : 'execution-failed',
      transactionHash: hash, explorerUrl: `${T4.explorer}/tx/${hash}`, blockNumber: Number(receipt.blockNumber),
      gasCost: result.event.actualGasCost.toString(), gasUsed: result.event.actualGasUsed.toString(),
      playerNativeBalance: native.toString(), playerEntryPointDeposit: deposit.toString() };
    invariant(journal[slot]?.hash === row.hash, 'PENDING_OPERATION_CHANGED');
    if (slot === 'recoveryPending' && result.executionSucceeded) {
      const original = journal.pending;
      invariant(original?.hash === row.cancelsHash, 'RECOVERY_BINDING_MISMATCH');
      // Block-tagged check is tied to the independently verified receipt.
      const consumed = await pendingNonce(original, receipt.blockNumber);
      archiveConsumed(original, 'pending', consumed, receipt.blockNumber, hash);
    }
    journal[slot] = null; journal.receipts.push(verified); persist();
    safeEmit({ type: 'receipt', receipt: verified });
    await refresh();
    if (!result.executionSucceeded) throw new FlowError('CONFIRMED_OPERATION_EXECUTION_FAILED', verified);
    return verified;
  }

  async function waitForReceipt(slot = 'pending') {
    invariant(journal[slot], 'NO_PENDING_OPERATION');
    const row = journal[slot];
    const started = Date.now();
    do {
      const result = await request('eth_getUserOperationReceipt', [row.hash], true);
      const found = await inspectReceipt(row, result, slot);
      if (found) return found;
      if (Date.now() - started >= receiptTimeoutMs) break;
      await sleep(pollIntervalMs);
      assertCurrent();
    } while (Date.now() - started < receiptTimeoutMs);
    assertCurrent();
    row.status = 'unresolved'; persist(); snapshotEvent();
    throw new FlowError('RECEIPT_UNRESOLVED_DO_NOT_RESUBMIT', { hash: row.hash });
  }

  async function sendOperation(callData, kind, useSession, recoveryOf = null) {
    const { op, expectedHash, reserve } = await makeOperation(callData, kind, useSession, recoveryOf);
    const slot = recoveryOf ? 'recoveryPending' : 'pending';
    // Full execution eth_call checks registration + permission + mandatory sponsor
    // before admission. The beneficiary is the connected owner, never a contract.
    await request('eth_call', [{ to: T4.entryPoint,
      data: encodeFunctionData({ abi: entryPoint09Abi, functionName: 'handleOps', args: [[op], owner] }),
      gas: toHex(25_000_000n) }, 'latest'], false);
    await ensureWallet();
    const row = { kind, hash: expectedHash, account, nonce: op.nonce.toString(),
      callDataHash: keccak256(op.callData), initCodeHash: keccak256(op.initCode), reserve: reserve.toString(),
      status: 'sending', submittedAt: new Date().toISOString(),
      ...(recoveryOf ? { cancelsHash: recoveryOf.hash } : {}) };
    journal[slot] = row;
    try { persist(); snapshotEvent(); assertCurrent(); }
    catch (error) {
      // The send transport has not been invoked. Roll back this local write,
      // including reentrant wallet teardown from storage or the UI callback.
      journal[slot] = null;
      try { persist(); } catch { /* A durable stale row remains conservative. */ }
      op.signature = '0x';
      throw error;
    }
    let accepted;
    try {
      // Deliberately ONE attempt. A network failure may mean the bundler accepted.
      accepted = await transportRequest('eth_sendUserOperation', [packRequest(op), T4.entryPoint], true);
      assertCurrent();
      invariant(accepted === expectedHash, 'BUNDLER_ADMISSION_HASH_MISMATCH');
      row.status = 'accepted'; persist();
    } catch (error) {
      row.status = 'unresolved';
      // A destroyed flow must not overwrite a newly mounted client's journal.
      // Its pre-send durable 'sending' record already preserves uncertainty.
      if (current()) persist();
      throw new FlowError('SEND_UNCERTAIN_CHECK_STATUS', { hash: expectedHash, cause: error.code ?? error.message });
    } finally { op.signature = '0x'; }
    return waitForReceipt(slot);
  }

  async function cancelPending() {
    return exclusive(async () => {
      invariant(account && journal.pending, 'NO_PENDING_OPERATION');
      invariant(!journal.recoveryPending, 'UNRESOLVED_RECOVERY_CHECK_STATUS');
      await ensureWallet(); await ensureNetwork();
      const original = journal.pending;
      const lane = BigInt(original.nonce) >> 64n;
      invariant(original.kind === 'submit-room' ? lane === BigInt(C.SmartSession) :
        ['enable-session', 'revoke-session'].includes(original.kind) && lane === 0n, 'INVALID_PENDING_NONCE_LANE');
      const found = await inspectReceipt(original, await request('eth_getUserOperationReceipt', [original.hash], true));
      if (found) return found;
      const consumed = await pendingNonce(original);
      if (consumed > BigInt(original.nonce)) {
        const resolved = archiveConsumed(original, 'pending', consumed, 'latest');
        persist(); await refresh(); return resolved;
      }
      const data = encodeFunctionData({ abi: entryPoint09Abi, functionName: 'incrementNonce', args: [lane] });
      return sendOperation(executeCall(T4.entryPoint, data), 'cancel-pending', false, original);
    });
  }

  async function reconcilePending() {
    return exclusive(async () => {
      await ensureNetwork();
      if (!journal.recoveryPending) return waitForReceipt();
      const recovery = journal.recoveryPending;
      const found = await inspectReceipt(recovery, await request('eth_getUserOperationReceipt', [recovery.hash], true), 'recoveryPending');
      if (found) return found;
      // An earlier owner operation can win the nonce race. Without a receipt,
      // record only that this recovery can no longer be included, not success.
      const consumed = await pendingNonce(recovery);
      if (consumed > BigInt(recovery.nonce)) {
        const resolved = archiveConsumed(recovery, 'recoveryPending', consumed, 'latest');
        persist();
        if (journal.pending) {
          const original = journal.pending;
          const originalReceipt = await inspectReceipt(original,
            await request('eth_getUserOperationReceipt', [original.hash], true));
          if (originalReceipt) return originalReceipt;
          const originalNonce = await pendingNonce(original);
          if (originalNonce > BigInt(original.nonce)) archiveConsumed(original, 'pending', originalNonce, 'latest');
          persist();
        }
        await refresh(); return resolved;
      }
      return waitForReceipt('recoveryPending');
    });
  }

  async function enableSession() {
    return exclusive(async () => {
      invariant(account, 'CONNECT_FIRST'); invariant(!journal.pending, 'UNRESOLVED_OPERATION_CHECK_STATUS');
      await refresh();
      assertCurrent();
      invariant(!room.settled, 'ROOM_ALREADY_SETTLED');
      invariant(!journal.session?.enabled, 'REVOKE_EXISTING_SESSION_FIRST');
      sessionSigner = privateKeyToAccount(generatePrivateKey());
      const validUntil = chainNow + BigInt(SESSION_SECONDS);
      const definition = buildSession({ account, signer: sessionSigner.address, contracts: C,
        verifierAbi: roomAbi, now: chainNow, validUntil });
      const permissionId = await read(C.SmartSession, SmartSessionAbi, 'getPermissionId', [definition]);
      invariant(HASH.test(permissionId), 'INVALID_PERMISSION_ID');
      journal.session = { permissionId, signer: sessionSigner.address, validUntil: validUntil.toString(),
        definition, enabled: false }; persist();
      const calls = [];
      if (!room.initialized) calls.push({ target: C.RoomVerifier,
        data: encodeFunctionData({ abi: roomAbi, functionName: 'register', args: [] }) });
      calls.push({ target: C.SmartSession, data: encodeFunctionData({ abi: SmartSessionAbi,
        functionName: 'enableSessions', args: [[definition]] }) });
      const receipt = await sendOperation(calls.length === 1 ? executeCall(calls[0].target, calls[0].data) : executeBatch(calls), 'enable-session', false);
      invariant(journal.session.enabled && room.initialized, 'GRANT_STATE_NOT_CONFIRMED');
      return receipt;
    });
  }

  async function submitRoom(actions) {
    return exclusive(async () => {
      invariant(account, 'CONNECT_FIRST'); invariant(!journal.pending, 'UNRESOLVED_OPERATION_CHECK_STATUS');
      await refresh();
      assertCurrent();
      invariant(room.initialized && !room.settled, 'ROOM_UNAVAILABLE');
      invariant(sessionSigner && journal.session?.enabled, 'SESSION_REQUIRES_OWNER_APPROVAL');
      invariant(Array.isArray(actions) && actions.length > 0 && actions.length <= 40 &&
        actions.every(a => Number.isInteger(a) && a >= 1 && a <= 3), 'INVALID_ROOM_ACTIONS');
      const bytes = `0x${actions.map(a => a.toString(16).padStart(2, '0')).join('')}`;
      const envelope = { account, chainId: BigInt(T4.chainId), verifier: C.RoomVerifier, rulesVersion: 1,
        runId: room.runId, roomId: room.roomId, nonce: room.nonce, startHash: room.startHash };
      // Contract replay rejects incomplete/invalid histories before a wallet send.
      const predicted = await read(C.RoomVerifier, roomAbi, 'preview', [envelope, bytes]);
      invariant(Number(predicted.outcome) !== 0, 'ROOM_NOT_FINISHED');
      const data = encodeFunctionData({ abi: roomAbi, functionName: 'submitRoom', args: [envelope, bytes] });
      const receipt = await sendOperation(executeCall(C.RoomVerifier, data), 'submit-room', true);
      invariant(room.settled && room.nonce === BigInt(envelope.nonce) + 1n, 'ROOM_SETTLEMENT_NOT_CONFIRMED');
      for (const key of ['hp', 'monsterHp', 'potions', 'potionsUsed', 'rng', 'turns', 'outcome', 'gold'])
        invariant(BigInt(room.result[key]) === BigInt(predicted[key]), `ROOM_RESULT_MISMATCH_${key}`);
      return receipt;
    });
  }

  async function revokeSession() {
    return exclusive(async () => {
      invariant(account && journal.session, 'NO_SESSION_TO_REVOKE');
      invariant(!journal.pending && !journal.recoveryPending, 'UNRESOLVED_OPERATION_CHECK_STATUS');
      await refresh();
      assertCurrent();
      if (!journal.session.enabled) { sessionSigner = null; return { alreadyRevoked: true }; }
      const data = encodeFunctionData({ abi: SmartSessionAbi, functionName: 'removeSession', args: [journal.session.permissionId] });
      const receipt = await sendOperation(executeCall(C.SmartSession, data), 'revoke-session', false);
      invariant(!journal.session.enabled, 'REVOCATION_NOT_CONFIRMED'); sessionSigner = null;
      return receipt;
    });
  }

  return {
    connect, enableSession, submitRoom, revokeSession, cancelPending, reconcilePending, getSnapshot,
    status: () => exclusive(refresh),
    abandonLocalSession: () => { sessionSigner = null; snapshotEvent(); },
    destroy: () => {
      destroyed = true; generation++; detached = true; sessionSigner = null;
      provider.removeListener?.('accountsChanged', accountsChanged);
      provider.removeListener?.('chainChanged', walletChanged);
      provider.removeListener?.('disconnect', walletChanged);
    },
  };
}
