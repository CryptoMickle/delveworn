import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OnchainLeaderboardIdentity } from "../app/onchain-leaderboard/onchain-leaderboard";

test("a display name keeps the linked wallet address visible and is escaped as text", () => {
  const player = "0x1234567890123456789012345678901234567890";
  const ui = renderToStaticMarkup(createElement(OnchainLeaderboardIdentity, {
    player, own: true, displayName: "<script>fake</script>", explorer: "https://explorer.invalid",
  }));
  assert.match(ui, /&lt;script&gt;fake&lt;\/script&gt;/);
  assert.doesNotMatch(ui, /<script>/);
  assert.match(ui, /href="https:\/\/explorer.invalid\/address\/0x1234567890123456789012345678901234567890"/);
  assert.match(ui, /0x1234/);
  assert.match(ui, /7890/);
  assert.match(ui, /YOU/);
});
