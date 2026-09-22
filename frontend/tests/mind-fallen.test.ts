import test from "node:test";
import assert from "node:assert/strict";
import { fallenJourney } from "./fixtures/mind-fallen";
import { transition } from "../app/living-dungeon/mind/engine";
import { aiFeedback, aiRequestBlock, FALLEN_GUIDANCE, type MindRequest } from "../app/living-dungeon/mind/ai-contract";
import { handleMind } from "../app/living-dungeon/mind/ai.server";
import { bind } from "../app/living-dungeon/mind/protocol";
import { envelope } from "../app/living-dungeon/mind/storage";

test("fallen requests explain recovery without authorization, cache or provider work", async () => {
  const run = fallenJourney(), saved = JSON.stringify(envelope(run));
  assert.equal(aiRequestBlock(run, 0), FALLEN_GUIDANCE);
  let authorized = 0, fetched = 0;
  for (const task of ["plan", "teach", "reflect", "director"] as const) {
    const body: MindRequest = { task, text: "Help me", binding: bind(run, `fallen-${task}`, "test"), save: envelope(run) };
    const response = await handleMind(new Request("https://delveworn.app/api/living-dungeon/mind", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify(body) }), {
      env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" },
      authorize: async () => { authorized++; return "allowed"; },
      fetchImpl: async () => { fetched++; throw new Error("No provider request should occur"); },
    });
    assert.equal(response.status, 200);
    const reply = await response.json();
    assert.equal(reply.reason, "fallen"); assert.equal(reply.source, "fallback");
    assert.equal(reply.plan, null); assert.equal(reply.teaching, null); assert.equal(reply.family, null);
    assert.equal(reply.usage, null); assert.equal(aiFeedback(reply), FALLEN_GUIDANCE);
  }
  assert.equal(authorized, 0); assert.equal(fetched, 0);
  assert.equal(JSON.stringify(envelope(run)), saved);
  const returned = transition(run, { type: "recover" });
  assert.equal(returned.activePlan, null); assert.equal(aiRequestBlock(returned, 0), null);
});
