import assert from "node:assert/strict";
import test from "node:test";
import { handleNpcDialogue } from "../app/living-dungeon/journey/npc-dialogue.server";
import { newCampaignSave, newOpeningSave } from "../app/living-dungeon/journey/side-trip";
import { restoreSave } from "../app/living-dungeon/journey/engine";
import { loan } from "./fixtures/journey";

const url = "https://game.example/api/living-dungeon/dialogue";
const request = (body: unknown, origin = "https://game.example") => new Request(url, {
  method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
});
const fresh = () => ({ npcId: "gary", text: "Could I borrow your key?", history: [], requestId: "test-npc-01", save: newCampaignSave() });
const options = {env: {LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key"}, authorize: async () => "allowed" as const};
const upstream = (json: unknown) => Response.json({status:"completed", output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(json)}]}]});

test("fresh provider response for every chat; only checked local requests and this speaker's conversation are sent", async () => {
  const history = Array.from({length: 12}, (_, index) => ({player: `Question ${index + 1}`, reply: `Answer ${index + 1}`}));
  const body = {...fresh(), history};
  const world = restoreSave(body.save)!;
  const contexts: {history: {player: string; reply: string}[]; facts: {description: string; roomObjects: string[]; openingWords?: string; availableRequests: {label: string}[]}}[] = [];
  const fetchImpl: typeof fetch = async (endpoint,init) => {
    assert.equal(endpoint,"https://api.openai.com/v1/responses");
    const posted = JSON.parse(String(init?.body));
    assert.equal(posted.store,false);
    assert.equal(posted.tools,undefined);
    const user = posted.input.find((entry: {role:string}) => entry.role === "user");
    contexts.push(JSON.parse(user.content[0].text));
    return upstream({reply:"I'd want it back before you leave."});
  };
  for (let i=0;i<2;i++) {
    const response = await handleNpcDialogue(request(body), {...options,fetchImpl});
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{speakerId:"gary",reply:"I'd want it back before you leave.",requestId:body.requestId,runId:world.runId,revision:world.turn});
  }
  assert.equal(contexts.length,2);
  assert.deepEqual(contexts[0].history,body.history);
  assert.equal(contexts[0].facts.openingWords,"An inspection? What are you here to inspect?");
  assert.match(contexts[0].facts.description, /goblin guard/i);
  assert.ok(contexts[0].facts.roomObjects.includes("Coil of rope"));
  assert.ok(!contexts[0].facts.roomObjects.includes("Iron key"));
  assert.ok(contexts[0].facts.availableRequests.some(action => action.label.includes("Borrow Gary")));
  assert.doesNotMatch(JSON.stringify(contexts[0]),/Beast Pens|kevin|archive-thud-record|queuedActions|"effects"/i);
  assert.deepEqual(restoreSave(body.save),world);
  body.save.entries.push({proposal:loan,roll:0});
  const next = await handleNpcDialogue(request(body), {...options,fetchImpl});
  assert.equal(next.status,200);
  assert.ok(contexts[2].facts.availableRequests.some(action => action.label.includes("Return Gary")));
  assert.ok(!contexts[2].facts.availableRequests.some(action => action.label.includes("Borrow Gary")));
});

test("ineligible speakers, fabricated client data, other origins and excess history are rejected without provider work", async () => {
  const b = fresh();
  let calls=0;
  const ops = {...options,fetchImpl:async () => { calls++; return upstream({reply:"Hello."}); }};
  for (const [body,status] of [
    [{...b,npcId:"kevin"},409],[{...b,npcId:"player"},409],[{...b,npcId:"safari-crocodile"},409],
    [{...b,save:newOpeningSave()},409],[{...b,world:{}},400],[{...b,save:{}},400],
    [{...b,history:Array(13).fill({player:"x",reply:"y"})},400],[{...b,history:[{player:"?",reply:"!",effects:[]}]},400],
    [{...b,text:"x".repeat(1001)},400],
  ] as const) assert.equal((await handleNpcDialogue(request(body),ops)).status,status);
  assert.equal((await handleNpcDialogue(request(b,"https://other.example"),ops)).status,403);
  assert.equal((await handleNpcDialogue(request(b),{...ops,authorize:async()=>"limited"})).status,429);
  assert.equal((await handleNpcDialogue(request(b),{...ops,env:{}})).status,503);
  assert.equal(calls,0);
});

test("provider output cannot return mechanics, and a timeout or malformed reply is an error", async () => {
  const b=fresh();
  for(const result of [{reply:"Take it.",effects:[{kind:"move",target:"key"}]}, {reply:""}, {reply:"x".repeat(1201)}, {speakerId:"kevin",reply:"I'm Kevin."}]) {
    const response=await handleNpcDialogue(request(b),{...options,fetchImpl:async()=>upstream(result)});
    assert.equal(response.status,502);
    assert.deepEqual(Object.keys(await response.json()),["message"]);
  }
  const delayed=await handleNpcDialogue(request(b),{...options,timeoutMs:25,fetchImpl:()=>new Promise<Response>(()=>{})});
  assert.equal(delayed.status,504);
  const failed=await handleNpcDialogue(request(b),{...options,fetchImpl:async()=>new Response("private upstream failure",{status:502})});
  assert.doesNotMatch(await failed.text(),/private upstream/);
  assert.equal(b.save.entries.length,0);
});
