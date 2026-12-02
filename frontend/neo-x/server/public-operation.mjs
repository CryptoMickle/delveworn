import { decodeAbiParameters, decodeFunctionData, decodeFunctionResult, encodeFunctionData, parseAbiParameters, zeroAddress } from "viem";
import { K1MeeValidatorAbi, NexusAbi, NexusAccountFactoryAbi, NexusBootstrapAbi, SmartSessionAbi } from "../core/abis.mjs";
import { accountInitialization, buildSession, executeBatch, executeCall, SPONSORED_DATA, T4 } from "../core/player-flow.mjs";

const equal = (a, b) => typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase();
const address = v => /^0x[0-9a-f]{40}$/i.test(v);
const hash = v => /^0x[0-9a-f]{64}$/i.test(v);
const block = v => v === "latest" || /^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(v);
const only = (obj, keys) => obj && Object.keys(obj).every(k => keys.includes(k));
function check(condition) { if (!condition) throw new Error("Request is outside the T4 demonstration scope."); }

export function validatePublicRead(method, p, bundler, m) {
  switch (method) {
    case "eth_chainId":
    case "eth_supportedEntryPoints":
    case "eth_maxPriorityFeePerGas":
      return check(p.length === 0);
    case "eth_getBlockByNumber":
      return check(p.length === 2 && block(p[0]) && p[1] === false);
    case "eth_getBalance":
    case "eth_getCode":
      return check(p.length === 2 && address(p[0]) && block(p[1]));
    case "eth_getTransactionByHash":
    case "eth_getTransactionReceipt":
    case "eth_getUserOperationReceipt":
      return check(p.length === 1 && hash(p[0]));
    case "eth_call": {
      const [call, at] = p;
      return check(!bundler && p.length === 2 && block(at) && only(call, ["to","data","gas"]) &&
        [T4.entryPoint, ...Object.values(m.contracts)].some(v => equal(v, call.to)) &&
        /^0x(?:[a-f0-9]{2}){4,}$/i.test(call.data) &&
        (call.gas === undefined || (block(call.gas) && call.gas !== "latest" && BigInt(call.gas) <= 25_000_000n)));
    }
    default: check(false);
  }
}

function initOwner(op, m) {
  if (op.initCode === "0x") return null;
  const factory = decodeFunctionData({ abi: NexusAccountFactoryAbi, data: "0x" + op.initCode.slice(42) });
  check(factory.functionName === "createAccount");
  const [, setup] = decodeAbiParameters(parseAbiParameters("address,bytes"), factory.args[0]);
  const bootstrap = decodeFunctionData({ abi: NexusBootstrapAbi, data: setup });
  check(bootstrap.functionName === "initNexusWithDefaultValidatorAndOtherModules");
  const owner = bootstrap.args[0];
  check(!equal(owner, zeroAddress) && equal(op.initCode, accountInitialization(owner, m.contracts).initCode));
  return owner;
}

function canonicalGrant(data, sender, manifest, now) {
  const decoded = decodeFunctionData({ abi: SmartSessionAbi, data });
  check(decoded.functionName === "enableSessions" && decoded.args[0].length === 1);
  const definition = decoded.args[0][0];
  const times = definition.userOpPolicies[0]?.initData;
  check(/^0x[0-9a-f]{24}$/i.test(times) && address(definition.sessionValidatorInitData));
  const validUntil = BigInt("0x" + times.slice(2, 14));
  const validFrom = BigInt("0x" + times.slice(14)) + 1n;
  check(validUntil > now && validFrom <= now + 60n);
  const expected = buildSession({ account: sender, signer: definition.sessionValidatorInitData,
    contracts: manifest.contracts, verifierAbi: manifest.verifierAbi, now: validFrom, validUntil });
  check(equal(data, encodeFunctionData({ abi: SmartSessionAbi, functionName: "enableSessions", args: [[expected]] })));
}

// inspectSend checks the outer gas, sponsor, recovery, value and target bounds
// first. Public sponsorship also requires the exact actions the player can issue.
export function validatePublicOperation(op, m, now = BigInt(Math.floor(Date.now() / 1000))) {
  check(only(op, ["sender","nonce","initCode","callData","accountGasLimits","preVerificationGas","gasFees","paymasterAndData","signature"]));
  check(equal(op.paymasterAndData, SPONSORED_DATA));
  const owner = initOwner(op, m);
  const { args: [mode, payload] } = decodeFunctionData({ abi: NexusAbi, data: op.callData });
  const isBatch = mode === "0x01" + "00".repeat(31);
  let calls;
  if (isBatch) {
    const [batch] = decodeAbiParameters(parseAbiParameters("(address target,uint256 value,bytes callData)[]"), payload);
    calls = batch.map(({ target, value, callData }) => { check(value === 0n); return { target, data: callData }; });
    check(calls.length === 2 && equal(calls[0].target, m.contracts.RoomVerifier) &&
      equal(calls[0].data, encodeFunctionData({ abi: m.verifierAbi, functionName: "register" })) &&
      equal(calls[1].target, m.contracts.SmartSession) && equal(op.callData, executeBatch(calls)));
  } else {
    const target = payload.slice(0, 42), data = "0x" + payload.slice(106);
    check(equal(op.callData, executeCall(target, data)));
    calls = [{ target, data }];
  }
  const { target, data } = calls.at(-1);
  const lane = BigInt(op.nonce) >> 64n;
  if (equal(target, m.contracts.SmartSession)) {
    check(lane === 0n && op.signature.length === 132);
    const decoded = decodeFunctionData({ abi: SmartSessionAbi, data });
    if (decoded.functionName === "removeSession") {
      check(!isBatch && equal(data, encodeFunctionData({ abi: SmartSessionAbi, functionName: "removeSession", args: decoded.args })));
    } else { canonicalGrant(data, op.sender, m, now); }
  } else if (equal(target, m.contracts.RoomVerifier)) {
    check(!isBatch && !owner && lane === BigInt(m.contracts.SmartSession));
    const decoded = decodeFunctionData({ abi: m.verifierAbi, data });
    check(decoded.functionName === "submitRoom");
    const [envelope, actions] = decoded.args;
    check(equal(envelope.account, op.sender) && Number(envelope.chainId) === T4.chainId &&
      equal(envelope.verifier, m.contracts.RoomVerifier) && Number(envelope.rulesVersion) === 1 &&
      /^0x(?:01|02|03){1,40}$/.test(actions) &&
      equal(data, encodeFunctionData({ abi: m.verifierAbi, functionName: "submitRoom", args: decoded.args })));
  } else { check(!isBatch && equal(target, T4.entryPoint) && lane === 0n); } // Exact owner cancellation checked by inspectSend.
  return owner;
}

export async function verifyPublicAccount(op, m, owner, read) {
  async function call(to, abi, functionName, args) {
    const data = encodeFunctionData({ abi, functionName, args });
    const response = await read("eth_call", [{ to, data }, "latest"]);
    check(!response.error && typeof response.result === "string");
    return decodeFunctionResult({ abi, functionName, data: response.result });
  }
  owner ??= await call(m.contracts.K1MeeValidator, K1MeeValidatorAbi, "smartAccountOwners", [op.sender]);
  check(!equal(owner, zeroAddress));
  const { initData, salt } = accountInitialization(owner, m.contracts);
  const expected = await call(m.contracts.NexusAccountFactory, NexusAccountFactoryAbi, "computeAccountAddress", [initData, salt]);
  check(equal(expected, op.sender));
}

