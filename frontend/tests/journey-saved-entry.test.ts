import test from "node:test";
import assert from "node:assert/strict";
import {savedJourneys,journeyEntry} from "../app/living-dungeon/journey/saved-journeys";
import {SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,CAMPAIGN_SAVE_KEY} from "../app/living-dungeon/journey/save-keys";
test("entry reads only presence and routes new, earlier, expanded and two-save players",()=>{
 for(const [earlier,expanded,path,label] of [[false,false,"/living-dungeon/journeys","Start your journey"],[true,false,"/living-dungeon","Open saved four-room journey"],[false,true,"/living-dungeon/adventure","Open saved alcove journey"],[true,true,"/living-dungeon/adventure","Open saved alcove journey"]] as const){
  const reads:string[]=[];const saved=savedJourneys(()=>({getItem(key){reads.push(key);return key===SAVE_KEY&&earlier||key===EXPEDITION_SAVE_KEY&&expanded?"unreadable-but-protected":null;}}));
  assert.equal(journeyEntry(saved).href,path);assert.equal(journeyEntry(saved).label,label);assert.deepEqual(reads,[SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,CAMPAIGN_SAVE_KEY]);
 }
});
test("a saved longer journey is preferred without inspecting its contents",()=>{
 const reads:string[]=[];const saved=savedJourneys(()=>({getItem(key){reads.push(key);return key===DEEPER_SAVE_KEY?"unreadable-but-protected":null;}}));
 assert.equal(journeyEntry(saved).href,"/living-dungeon/deeper");assert.deepEqual(reads,[SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,CAMPAIGN_SAVE_KEY]);
});
test("unavailable storage and loading never silently select a fresh expedition",()=>{
 const saved=savedJourneys(()=>{throw Error("blocked");});assert.equal(saved.unavailable,true);assert.equal(journeyEntry(saved).href,"/living-dungeon/journeys");assert.equal(journeyEntry(null).href,"/living-dungeon/journeys");
});

test("a saved Heart journey continues separately even with older saved slots",()=>{
 const saved=savedJourneys(()=>({getItem(key){return key===CAMPAIGN_SAVE_KEY?null:"unreadable-but-protected";}}));
 assert.equal(journeyEntry(saved).href,"/living-dungeon/heart");
});

test("an explicitly saved story journey resumes without replacing older slots",()=>{
 for(const older of [false,true]) {
  const saved=savedJourneys(()=>({getItem(key){return key===CAMPAIGN_SAVE_KEY||older?"unreadable-but-protected":null;}}));
  assert.equal(journeyEntry(saved).href,"/living-dungeon/campaign");
  assert.equal(journeyEntry(saved).label,"Continue your story journey");
 }
});
