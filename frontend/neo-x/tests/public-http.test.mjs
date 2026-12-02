import test from "node:test";
import assert from "node:assert/strict";
import { encodeFunctionData, encodeFunctionResult, toHex } from "viem";
import { GET } from "../../app/api/neo-x/config/route.ts";
import { POST } from "../../app/api/neo-x/rpc/route.ts";
import { buildSession, accountInitialization, executeCall, executeBatch, SPONSORED_DATA, T4 } from "../core/player-flow.mjs";
import { K1MeeValidatorAbi, NexusAccountFactoryAbi, SmartSessionAbi } from "../core/abis.mjs";
import { loadManifest } from "../server/relay.mjs";
import { validatePublicOperation, validatePublicRead, verifyPublicAccount } from "../server/public-operation.mjs";

const origin = "https://neo-x.example.test";
const storeUrl = "https://storage.example.test";
const owner = toHex(471, { size: 20 });
const sender = toHex(472, { size: 20 });
const signer = toHex(473, { size: 20 });
const manifest = await loadManifest();
const contracts = manifest.contracts;
const register = encodeFunctionData({ abi: manifest.verifierAbi, functionName: "register" });
const now = BigInt(Math.floor(Date.now() / 1000));
function grant({ duration = 7200n } = {}) {
  const session = buildSession({ account: sender, signer, contracts, verifierAbi: manifest.verifierAbi, now, validUntil: now + duration });
  return encodeFunctionData({ abi: SmartSessionAbi, functionName: "enableSessions", args: [[session]] });
}
function operation(callData, updates = {}) {
  return { sender, nonce: "0x0", initCode: "0x", callData,
    accountGasLimits: toHex((3_000_000n << 128n) + 2_000_000n, { size: 32 }), preVerificationGas: "0x30d40",
    gasFees: toHex((1_000_000_000n << 128n) + 2_000_000_000n, { size: 32 }),
    paymasterAndData: SPONSORED_DATA, signature: "0x" + "ab".repeat(65), ...updates };
}
function request(route, payload, overrides = {}, base = origin) {
  const headers = { host: new URL(base).host, ...(payload ? { origin: base, "content-type": "application/json" } : {}), ...overrides };
  return new Request(base + "/api/neo-x/" + route, { method: payload ? "POST" : "GET", headers,
    ...(payload ? { body: typeof payload === "string" ? payload : JSON.stringify(payload) } : {}) });
}
const read = { method: "eth_chainId", bundler: false, params: [] };

test("unavailable upstream on sponsored setup returns 503 before any broadcast or send allowance", async t => {
  const env = { NEO_X_PLAYER_T4:"1", NEO_X_PUBLIC_ORIGIN:origin, NEO_X_REDIS_REST_URL:storeUrl,
    NEO_X_REDIS_REST_TOKEN:"local-test-value", NODE_ENV:"production" };
  const previous = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env,env);
  t.after(() => { for (const [k,v] of Object.entries(previous)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
  const upstreamMethods = [];
  let sendAllowanceAccesses = 0;
  t.mock.method(globalThis,"fetch",async (url, init) => {
    const args = JSON.parse(init.body);
    if (String(url) === storeUrl) {
      if (args.includes("neo-x:t4:m1:sends") || args.some(v => typeof v === "string" && v.includes("HINCRBY"))) sendAllowanceAccesses++;
      return Response.json({result: args[0] === "EVAL" && args[1].includes("ZSCORE") ? 0 : 1});
    }
    upstreamMethods.push(args.method);
    if (String(url) === T4.rpc && args.method === "eth_chainId") return Response.json({result:toHex(T4.chainId)});
    throw new TypeError("fetch failed");
  });
  const initial = operation(executeBatch([{target:contracts.RoomVerifier,data:register},{target:contracts.SmartSession,data:grant()}]),
    {initCode:accountInitialization(owner,contracts).initCode});
  const response = await POST(request("rpc",{method:"eth_sendUserOperation",params:[initial,T4.entryPoint],bundler:true}));
  assert.equal(response.status,503);
  assert.deepEqual((await response.json()).error,{code:-32000,message:"T4 service is temporarily unavailable. Please try again later."});
  assert.ok(upstreamMethods.length > 0);
  assert.ok(!upstreamMethods.includes("eth_sendUserOperation"));
  assert.equal(sendAllowanceAccesses,0);
});

test("public route opt-in, configured HTTPS host, body limits and closed storage errors", async t => {
  const env = { NEO_X_PLAYER_T4:"1", NEO_X_PUBLIC_ORIGIN:origin, NEO_X_REDIS_REST_URL:storeUrl,
    NEO_X_REDIS_REST_TOKEN:"local-test-value", NODE_ENV:"production" };
  const previous = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env, env);
  t.after(() => { for (const [k,v] of Object.entries(previous)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
  let storage = true;
  const called = [];
  let submitted = 0;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const body = JSON.parse(init.body);
    called.push(String(url));
    if (String(url) === storeUrl) {
      assert.equal(init.headers.authorization, "Bearer local-test-value");
      if (!storage) return Response.json({}, { status: 503 });
      if (body[0] === "PING") return Response.json({ result:"PONG" });
      if (body[0] === "EVAL") return Response.json({ result:body[1].includes("ZSCORE") ? 0 : 1 });
      if (body[0] === "ZREM") return Response.json({ result:1 });
      assert.fail("Unexpected storage call");
    }
    assert.ok([T4.rpc, T4.bundler].includes(String(url)));
    if (body.method === "eth_chainId") return Response.json({ result:toHex(T4.chainId) });
    if (body.method === "eth_call") {
      assert.equal(body.params[0].to, contracts.NexusAccountFactory);
      return Response.json({ result: encodeFunctionResult({ abi:NexusAccountFactoryAbi, functionName:"computeAccountAddress", result:sender }) });
    }
    assert.equal(body.method, "eth_sendUserOperation");
    assert.equal(String(url), T4.bundler);
    submitted++;
    return Response.json({ result:toHex(1, {size:32}) });
  });
  const available = await GET(request("config"));
  assert.equal(available.status,200);
  assert.equal((await available.json()).chainId,T4.chainId);
  assert.equal(available.headers.get("cache-control"),"no-store");
  for (const h of [{ host:"other.example.test" }, { origin:"https://other.example.test" }, { origin:"null" },
    { "x-forwarded-host":"other.example.test" }, { "x-forwarded-proto":"http" }, { "sec-fetch-site":"cross-site" }]) {
    assert.equal((await POST(request("rpc",read,h))).status,403);
  }
  assert.equal((await GET(request("config",null,{}, "http://neo-x.example.test"))).status,404);
  assert.equal((await POST(request("rpc", read, { "content-type":"text/plain" }))).status,415);
  assert.equal((await POST(request("rpc","[" + "x".repeat(131072)))).status,413);
  assert.deepEqual(called,[storeUrl]);
  const success = await POST(request("rpc",read));
  assert.equal(success.status,200);
  assert.deepEqual(await success.json(),{result:toHex(T4.chainId)});
  const initial = operation(executeBatch([{target:contracts.RoomVerifier,data:register},{target:contracts.SmartSession,data:grant()}]),
    {initCode:accountInitialization(owner,contracts).initCode});
  const sponsorResponse = await POST(request("rpc", {method:"eth_sendUserOperation", params:[initial,T4.entryPoint], bundler:true}));
  assert.equal(sponsorResponse.status,200);
  assert.deepEqual(await sponsorResponse.json(),{result:toHex(1,{size:32})});
  assert.equal(submitted,1);
  storage = false;
  const previousUpstreamCalls = called.filter(u => u !== storeUrl).length;
  assert.equal((await GET(request("config"))).status,503);
  assert.equal((await POST(request("rpc",read))).status,503);
  assert.equal(called.filter(u => u !== storeUrl).length,previousUpstreamCalls);
  delete process.env.NEO_X_REDIS_REST_TOKEN;
  assert.equal((await GET(request("config"))).status,503);
  delete process.env.NEO_X_PLAYER_T4;
  assert.equal((await GET(request("config"))).status,404);
});

test("initial setup, renewal, one room and owner revocation match the public operation contract", async () => {
  const enable = grant();
  const setup = operation(executeBatch([{target:contracts.RoomVerifier,data:register},{target:contracts.SmartSession,data:enable}]),
    { initCode:accountInitialization(owner,contracts).initCode });
  assert.equal(validatePublicOperation(setup,manifest,now).toLowerCase(),owner.toLowerCase());
  assert.equal(validatePublicOperation(operation(executeCall(contracts.SmartSession,enable)),manifest,now),null);
  const envelope = { account:sender, chainId:BigInt(T4.chainId), verifier:contracts.RoomVerifier, rulesVersion:1,
    runId:1n, roomId:1, nonce:0n, startHash:toHex(0,{size:32}) };
  const submit = encodeFunctionData({abi:manifest.verifierAbi,functionName:"submitRoom",args:[envelope,"0x01020101"]});
  const play = operation(executeCall(contracts.RoomVerifier,submit),{nonce:toHex(BigInt(contracts.SmartSession)<<64n)});
  assert.equal(validatePublicOperation(play,manifest,now),null);
  const revoke = encodeFunctionData({abi:SmartSessionAbi,functionName:"removeSession",args:[toHex(1,{size:32})]});
  assert.equal(validatePublicOperation(operation(executeCall(contracts.SmartSession,revoke)),manifest,now),null);
  assert.throws(()=>validatePublicOperation(operation(executeCall(contracts.RoomVerifier,register)),manifest,now));
  assert.throws(()=>validatePublicOperation(setup,manifest,now+7200n));
  assert.throws(()=>validatePublicOperation({...setup,initCode:setup.initCode+"00"},manifest,now));
  assert.throws(()=>validatePublicRead("eth_call",[{to:owner,data:register},"latest"],false,manifest));
  const probe = async (_method,[tx]) => {
    if (tx.to === contracts.K1MeeValidator) return {result:encodeFunctionResult({abi:K1MeeValidatorAbi,functionName:"smartAccountOwners",result:owner})};
    assert.equal(tx.to,contracts.NexusAccountFactory);
    return {result:encodeFunctionResult({abi:NexusAccountFactoryAbi,functionName:"computeAccountAddress",result:sender})};
  };
  await verifyPublicAccount(setup,manifest,owner,probe);
  await verifyPublicAccount(play,manifest,null,probe);
  await assert.rejects(verifyPublicAccount({...play,sender:owner},manifest,null,probe));
});

