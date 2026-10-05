import test from "node:test";
import assert from "node:assert/strict";
import { compactEffectSchema, compactEffectDefinitions, expandProviderProposal, wireFields, providerUsage } from "../app/living-dungeon/journey/provider-wire";
import { schema } from "../app/living-dungeon/journey/ai.server";
import { validProposal, type Effect, type Proposal } from "../app/living-dungeon/journey/engine";
import { proposal as p, effect as e } from "./fixtures/journey";

const kinds = Object.keys(wireFields) as Effect["kind"][];
const compact = (effect: Effect) => Object.fromEntries(["kind", ...wireFields[effect.kind]].map(field => [field, effect[field as keyof Effect]]));
const defaults = (kind: Effect["kind"]): Effect => e({kind, target: "", place: kind === "read" ? "player" : "table"});

for (const kind of kinds) test(`compact ${kind} preserves every meaningful field and restores canonical defaults`, () => {
  const fields = { target: "$2", tag: "bound", enabled: true, place: "gate", materials: ["$0", "chosen-cord"], name: "Chosen creative name", traits: ["portable", "cloth"], text: "Exact words or physical description." };
  const original = { ...defaults(kind), ...Object.fromEntries(wireFields[kind].map(field => [field, fields[field]])) } as Effect;
  const wire = { ...p([original]), effects: [compact(original)] };
  const result = expandProviderProposal(wire, kinds);
  assert.deepEqual(result, p([original]));
  assert.equal(validProposal(result), true);
  assert.equal(JSON.stringify(result).includes('"queuedActions"'), false);
});

test("legacy complete proposals retain all original field values byte-for-byte", () => {
  const legacy = p([e({ kind: "say", target: "gary", place: "player", text: "I keep my own key." })]);
  assert.equal(expandProviderProposal(legacy, kinds), legacy);
  assert.equal(JSON.stringify(expandProviderProposal(legacy, kinds)), JSON.stringify(legacy));
});

test("compact effects reject mixed, unknown, missing and irrelevant fields instead of stripping them", () => {
  const first = e({kind: "say", target: "gary", text: "No."}), second = e({kind: "move", target: "key", place: "player"});
  for (const effects of [
    [first, compact(second)], [{kind:"say",target:"gary"}], [{kind:"say",target:"gary",text:"No.",enabled:true}],
    [{kind:"unknown",target:"gary"}], [{kind:"say",target:"gary",text:12}], [{kind:"wait",name:"hidden"}],
  ]) assert.equal(expandProviderProposal({...p([first]),effects}, kinds), null);
  assert.equal(expandProviderProposal({...p([first]),effects:[compact(first)],queuedActions:[]},kinds),null);
  assert.equal(expandProviderProposal({...p([first]),effects:[compact(first)]},["wait"]),null);
});

test("meaningful subtypes retain consent, operator, chosen tool, debt, references and read version", () => {
  const originals = [
    e({kind:"operate",target:"milo",name:"gary",tag:"bound",enabled:false,materials:["key"]}),
    e({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]}),
    e({kind:"agreement",target:"kevin",name:"release",text:"debt-7-2"}),
    e({kind:"help",target:"milo",name:"hold",place:"gate",materials:["chosen-cord","door"]}),
    e({kind:"tag",target:"witness",tag:"bound",enabled:true,materials:["chosen-cord"]}),
    e({kind:"read",target:"archive-thud-record",place:"player",name:"custody-note"}),
  ];
  assert.deepEqual(expandProviderProposal({...p(originals),effects:originals.map(compact)},kinds),p(originals));
  const built = p([
    defaults("craft"), defaults("place"),
  ]);
  built.effects[0] = { ...built.effects[0], name:"A cloth-and-cord curtain",materials:["cloth","rope"],traits:["cloth","portable"],text:"A hung cloth curtain with a cord edge.",place:"player" };
  built.effects[1] = { ...built.effects[1], target:"$0",name:"between",materials:["player","gary"] };
  assert.deepEqual(expandProviderProposal({...built,effects:built.effects.map(compact)},kinds),built);
});

test("schema variants remain strict, expose every kind once, and only require meaningful fields", () => {
  const result = compactEffectSchema(schema.properties.effects.items.properties,kinds);
  const definitions = compactEffectDefinitions(schema.properties.effects.items.properties);
  assert.deepEqual(result.anyOf.flatMap(item=>item.properties.kind.enum).sort(),[...kinds].sort());
  for (const variant of result.anyOf) {
    assert.equal(variant.additionalProperties,false);
    assert.deepEqual([...variant.required].sort(),Object.keys(variant.properties).sort());
    for(const kind of variant.properties.kind.enum) assert.deepEqual(variant.required,["kind",...wireFields[kind as Effect["kind"]]]);
    for (const [field, definition] of Object.entries(variant.properties)) {
      if (field === "kind") continue;
      assert.ok("$ref" in definition && typeof definition.$ref === "string");
      const ref = definition.$ref;
      assert.equal(ref, `#/$defs/effect_${field}`);
      assert.deepEqual(definitions[ref.split("/").at(-1)!],schema.properties.effects.items.properties[field as keyof Effect]);
    }
  }
  assert.throws(()=>compactEffectSchema(schema.properties.effects.items.properties,["invented"]));
});

test("usage diagnostics accept only allowlisted bounded numeric token counters", () => {
  const body={usage:{input_tokens:12000,output_tokens:170,total_tokens:12170,input_tokens_details:{cached_tokens:10000,private:"secret"},account:"secret"},secret:"do not forward"};
  assert.deepEqual(providerUsage(body),{inputTokens:12000,outputTokens:170,totalTokens:12170,cachedInputTokens:10000});
  for(const invalid of [-1,1.5,"100",Infinity,1_000_000_001,null]) assert.deepEqual(providerUsage({usage:{input_tokens:invalid,output_tokens:invalid,total_tokens:invalid,input_tokens_details:{cached_tokens:invalid}}}),{});
  for(const invalid of [null,[],"secret",{usage:null},{usage:[]}]) assert.deepEqual(providerUsage(invalid),{});
});

test("representative provider output is shorter without changing canonical proposals", () => {
  const proposal:Proposal=p([
    e({kind:"say",target:"player",text:"Gary, where do you keep the key?"}),
    e({kind:"say",target:"gary",text:"On my belt. I will lend it if you promise to return it."}),
    e({kind:"tag",target:"door",tag:"open",enabled:true}),
  ]);
  const wire={...proposal,effects:proposal.effects.map(compact)};
  assert.deepEqual(expandProviderProposal(wire,kinds),proposal);
  const oldLength=JSON.stringify(proposal).length,newLength=JSON.stringify(wire).length;
  assert.ok(newLength<oldLength*.7, `${oldLength} -> ${newLength}`);
  console.log(`Provider wire example: ${oldLength} -> ${newLength} characters (${Math.round((1-newLength/oldLength)*100)}% shorter).`);
});
