import test from "node:test";
import assert from "node:assert/strict";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { displayName, entityName, favorAvailability, isMilo, isMiloEcho, roomSubtitle, worldText } from "../app/living-dungeon/mind/identities";
import { echoScene } from "../app/living-dungeon/tutorial/lessons";
import { decodeSave, envelope } from "../app/living-dungeon/mind/storage";
import { entity } from "../app/living-dungeon/mind/world";
import { kevinJourney } from "./fixtures/mind-kevin";

test("historical authored room quote changes only in its subtitle presentation", () => {
  const oldQuote = "“I was part of what waits beneath us. Teach me another way.”";
  const currentQuote = "“I know these tunnels. You decide how we get through them together.”";
  assert.equal(roomSubtitle(oldQuote), currentQuote);
  assert.equal(roomSubtitle(currentQuote), currentQuote);
  assert.equal(worldText(oldQuote), oldQuote, "the same words can be a player's maneuver name");
  assert.equal(roomSubtitle("“The relic is my friend.”"), "“The relic is my friend.”");
  assert.equal(worldText(`The relic used ${oldQuote}`), `Tilly used ${oldQuote}`);
});

test("Tilly's presentation preserves saved identities and player-authored maneuver names", () => {
  const run = createRun(413, "rook-identity"), saved = JSON.stringify(envelope(run));
  assert.match(worldText(run.relic.line), /^I'm Tilly\./);
  assert.equal(worldText(run.notice), "Teach Tilly one principle. The words stay between you.");
  assert.equal(worldText("The relic flew to the captive and caught the blow in its light. You lost 4 health; it spent 3 energy."), "Tilly flew to the captive and caught the blow in her light. You lost 4 health; she spent 3 energy.");
  assert.equal(worldText("The journey taught the relic that your survival is its responsibility, too."), "The journey taught Tilly that your survival is her responsibility, too.");
  assert.equal(worldText('The relic used “The relic and its light”.'), 'Tilly used “The relic and its light”.');
  assert.equal(worldText("Storm needs 4 relic energy."), "Storm needs 4 energy.");
  assert.equal(worldText('Rook remembered “Rook’s rescue”.'), 'Tilly remembered “Rook’s rescue”.');
  assert.equal(roomSubtitle("What did your last rescue teach Rook?"), "What did your last rescue teach Tilly?");
  assert.equal(JSON.stringify(envelope(run)), saved);
  assert.deepEqual(decodeSave(saved), run);
});

test("Milo's public identity maps old saves, witnesses and his echo without rewriting historical world names", () => {
  const run = createRun(414, "milo-identity"), saved = JSON.stringify(envelope(run));
  const captive = entity(run.room, "captive")!;
  assert.ok(isMilo(run.room, captive));
  assert.equal(entityName(run.room, captive), "Milo Wrongturn · Cartographer");
  assert.equal(worldText("Freed Ilyr the Cartographer."), "Freed Milo Wrongturn · Cartographer.");
  assert.equal(worldText('Remembered “Ilyr the Cartographer”: Ilyr the Cartographer went free.'), 'Remembered “Ilyr the Cartographer”: Milo Wrongturn · Cartographer went free.');
  assert.equal(displayName("The Nameless Scribe"), "Nell Quill · Archive keeper");
  const echo = echoScene(), reflection = entity(echo.room, "captive")!;
  assert.ok(isMiloEcho(echo.room, reflection));
  assert.equal(isMilo(echo.room, reflection), false);
  assert.equal(entityName(echo.room, reflection), "Milo’s Echo");
  assert.equal(JSON.stringify(envelope(run)), saved);
  assert.deepEqual(decodeSave(saved), run);
});

test("Kevin's rescue funds real help with causal evidence, once per chamber, and survives reload", () => {
  const run = kevinJourney(), kevin = run.relationships.find(r => r.id === "kiln")!;
  const original = JSON.stringify(envelope(run));
  assert.equal(displayName(kevin.name), "Quartermaster Kevin");
  assert.equal(entityName(run.room, entity(run.room, "guardian")!), "Gronk · Orc");
  assert.equal(kevin.debt, 1);
  assert.ok(favorAvailability(run, kevin).supplies);
  for (const help of ["supplies", "silence"] as const) {
    const next = transition(run, { type: "favor", relationshipId: kevin.id, help });
    assert.equal(next.relationships.find(r => r.id === kevin.id)!.debt, 0);
    if (help === "supplies") assert.equal(next.player.potions, run.player.potions + 1);
    else {
      assert.equal(entity(next.room, "relay")!.active, false);
      assert.ok(next.reports.filter(r => r.delivered === null).every(r => r.intercepted));
    }
    const repayment = next.facts.findLast(f => f.actor === kevin.id && f.kind === "choice")!;
    assert.ok(repayment.sources.some(id => run.facts.some(f => f.id === id && f.room === 1 && f.operation?.verb === "RELEASE")));
    assert.match(worldText(repayment.text), /^Quartermaster Kevin repaid a favour:/);
    assert.equal(transition(next, { type: "favor", relationshipId: kevin.id, help }), next);
    assert.deepEqual(decodeSave(JSON.stringify(envelope(next))), next);
    assert.equal(favorAvailability(next, next.relationships.find(r => r.id === kevin.id)!).supplies, false);
  }
  assert.equal(JSON.stringify(envelope(run)), original, "display names never rewrite the save or plan binding");
  assert.deepEqual(decodeSave(original), run);
  assert.equal(worldText('Remembered “The Masked Warden”: The Ash Bearer went free.'), 'Remembered “The Masked Warden”: Quartermaster Kevin went free.');
});
