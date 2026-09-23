import assert from "node:assert/strict";
import test from "node:test";
import { somniaSessionFailureMessage } from "../app/somnia-session-feedback";

test("session failures distinguish declined, pending and disconnected wallet requests", () => {
  assert.match(somniaSessionFailureMessage({ cause: { code: 4001 } }), /declined/);
  assert.match(somniaSessionFailureMessage({ code: -32002 }), /pending request/);
  assert.match(somniaSessionFailureMessage(new Error("Connected MetaMask account changed during session setup.")), /Reconnect/);
  assert.match(somniaSessionFailureMessage(new Error("Switch MetaMask to Somnia Shannon Testnet")), /Switch MetaMask/);
});

test("sponsorship failures offer standard play without exposing provider payloads", () => {
  const result = somniaSessionFailureMessage(new Error("pm_sponsorUserOperation: unauthorized; payload=private signing details"));
  assert.match(result, /sponsored network fees/);
  assert.match(result, /standard MetaMask/);
  assert.doesNotMatch(result, /payload|private signing details/);
  const cyclic: { cause?: unknown } = {};
  cyclic.cause = cyclic;
  assert.match(somniaSessionFailureMessage(cyclic), /progress is kept/);
});
