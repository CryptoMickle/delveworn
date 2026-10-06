import assert from "node:assert/strict";

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Test fixtures inspect the current request by role rather than its index.
 * The transport may prepend a reusable developer prefix. Do not silently pick
 * another block if a malformed or ambiguous request reaches a mocked provider. */
export function providerInputText(value: unknown): string {
  assert.ok(record(value) && Array.isArray(value.input));
  const users = value.input.filter(item => record(item) && item.role === "user");
  assert.equal(users.length, 1, "one current user input");
  const content = users[0].content;
  assert.ok(Array.isArray(content));
  const blocks = content.filter(block => record(block) && block.type === "input_text");
  assert.equal(blocks.length, 1, "one current user text block");
  assert.equal(typeof blocks[0].text, "string");
  return blocks[0].text;
}

/** Read exactly the instructions sent to the provider, retaining legacy and
 * ChatGPT-plan top-level instructions as well as the modern developer prefix. */
export function providerInstructionsText(value: unknown): string {
  assert.ok(record(value));
  if (typeof value.instructions === "string") return value.instructions;
  assert.ok(Array.isArray(value.input));
  const prefix: string[] = [];
  for (const message of value.input) {
    if (!record(message) || message.role !== "developer") break;
    assert.ok(Array.isArray(message.content));
    for (const block of message.content) {
      assert.ok(record(block) && block.type === "input_text" && typeof block.text === "string");
      prefix.push(block.text);
    }
  }
  assert.ok(prefix.length, "developer instructions exist");
  return prefix.join("");
}
