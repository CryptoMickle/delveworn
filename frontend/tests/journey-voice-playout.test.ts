import test from "node:test";
import assert from "node:assert/strict";
import {TillyPlayoutBuffer,VOICE_SAMPLE_RATE,VOICE_PITCH_RATE} from "../app/living-dungeon/journey/voice-audio";
import {spokenOutcome} from "../app/living-dungeon/journey/voice-copy";
const pcm=(size:number,offset=0)=>Float32Array.from({length:size},(_,i)=>(offset+i)%6000/10000);
test("a short first network packet is held until there is a playable lead",()=>{
 const q=new TillyPlayoutBuffer();assert.deepEqual(q.push(pcm(2400),0),[]);assert.deepEqual(q.push(pcm(2400,2400),.18),[]);
 const first=q.push(pcm(8400,4800),.3);assert.equal(first.length,1);assert.ok(first[0].when>=.3);assert.ok(first[0].pcm.length/VOICE_SAMPLE_RATE/VOICE_PITCH_RATE>=.5);
 assert.deepEqual(first[0].pcm,pcm(13200));
 const next=q.push(pcm(2400,13200),.42);assert.equal(next[0].when,first[0].when+first[0].pcm.length/VOICE_SAMPLE_RATE/VOICE_PITCH_RATE);
 const tail=q.push(pcm(17,15600),.45,true);assert.equal(tail[0].pcm.length,17);assert.equal(tail[0].when,next[0].when+next[0].pcm.length/VOICE_SAMPLE_RATE/VOICE_PITCH_RATE);
 assert.deepEqual(q.push(pcm(100),1),[],"completed replies cannot restart");
});
test("a real stall refills once instead of playing a string of isolated syllables",()=>{
 const q=new TillyPlayoutBuffer(),first=q.push(pcm(14400),0);assert.equal(first.length,1);
 assert.deepEqual(q.push(pcm(2400,14400),1),[]);assert.deepEqual(q.push(pcm(12000,16800),1.15),[]);
 const resumed=q.push(pcm(7200,28800),1.3);assert.equal(resumed.length,1);assert.ok(resumed[0].pcm.length/VOICE_SAMPLE_RATE/VOICE_PITCH_RATE>=.8);assert.ok(resumed[0].when>1.3);
 assert.deepEqual(resumed[0].pcm,pcm(21600,14400));
});
test("a short complete reply and a final partial packet play without waiting for more bytes",()=>{
 const q=new TillyPlayoutBuffer();assert.deepEqual(q.push(pcm(480),2),[]);const end=q.push(pcm(241,480),2.1,true);assert.equal(end.length,1);assert.deepEqual(end[0].pcm,pcm(721));
 assert.deepEqual(new TillyPlayoutBuffer().push(new Float32Array(),0,true),[]);
});
test("coalescing tiny network packets preserves every sample and one ordered audio clock",()=>{
 const q=new TillyPlayoutBuffer(),blocks:ReturnType<TillyPlayoutBuffer["push"]>=[];
 for(let i=0;i<48000;i+=240)blocks.push(...q.push(pcm(240,i),i/96000));
 blocks.push(...q.push(pcm(31,48000),.51,true));
 assert.ok(blocks.length<20,"network packets should not each become an audio source");
 assert.deepEqual(Float32Array.from(blocks.flatMap(b=>Array.from(b.pcm))),pcm(48031));
 for(let i=1;i<blocks.length;i++)assert.equal(blocks[i].when,blocks[i-1].when+blocks[i-1].pcm.length/VOICE_SAMPLE_RATE/VOICE_PITCH_RATE);
});
test("speech omits speaker labels while preserving dialogue, names within lines and chronological order",()=>{
 const lines=['You: “Gary, are you hungry?”','Gary: “Yes. Very hungry.”','You: “Would cheese help?”','Gary: “Cheese would help.”'];
 assert.equal(spokenOutcome(["You talked.",...lines]),"Gary, are you hungry? Yes. Very hungry. Would cheese help? Cheese would help.");
 for (const name of ["You","Gary","Milo Wrongturn","Quartermaster Kevin","The Witness","Echo"]) {
  assert.equal(spokenOutcome([`${name}: “Ask Gary: is the gate open?”`]),"Ask Gary: is the gate open?");
 }
 assert.equal(spokenOutcome(["It worked.",lines[0],lines[1],"Brass bell → your satchel."]),"It worked. Gary, are you hungry? Yes. Very hungry. Brass bell is now in your satchel.");
});
test("a shortened reply retains the actual rescue without moving later dialogue ahead of earlier dialogue",()=>{
 const text=spokenOutcome(["It worked.","You promise Gary: "+"A long promise. ".repeat(30),'Gary: “Agreed.”',"Milo is free.",'Milo: “Thank you!”']);
 assert.ok(text.indexOf("Agreed.")<text.indexOf("Milo is free."));assert.ok(text.indexOf("Milo is free.")<text.indexOf("Thank you!"));assert.match(text,/More in the full reply/);assert.ok(text.length<300);
});
