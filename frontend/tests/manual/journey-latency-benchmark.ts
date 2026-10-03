/** Local synthetic baseline. No provider calls, credentials or player storage. */
import {createHash} from 'node:crypto';
import {newLivingSave,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {readJourney,groundedContext} from '../../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
import {effect,proposal} from '../fixtures/journey';
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const summary=(values:number[])=>({n:values.length,medianMs:Math.round([...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]),maxMs:Math.round(Math.max(...values))});
const results=[];
for(const version of [4,11,15]) for(const count of [120,500,1000]) {
 const current=version===15?newHeartSave():newLivingSave();current.runId=`latency-v${version}-n${count}`;
 const save:Save=version===4?{version:4,runId:current.runId,entries:[]}:current;
 save.entries=Array.from({length:count},(_,i)=>({proposal:proposal([effect({kind:'say',target:'milo',text:`The map marks corridor ${i%50}. Let us keep checking the way ahead.`})]),roll:i%100}));
 const rawWorld=restoreSave(save);if(!rawWorld)throw new Error('Invalid baseline');
 for(const representation of ['raw','archive']) {
  const sample=representation==='archive'?compactSave(save):save;
  const replayTimes:number[]=[],contextTimes:number[]=[];let worldHash='',memoryHash='',contextBytes=0;
  for(let repeat=0;repeat<3;repeat++) {
   const start=performance.now(),replayed=readJourney(sample);replayTimes.push(performance.now()-start);
   if(!replayed||hash(replayed.world)!==hash(rawWorld))throw new Error('World changed during validated replay');
   worldHash=hash(replayed.world);memoryHash=hash(replayed.memory);
   const contextStart=performance.now(),context=groundedContext(replayed.world,replayed.memory,'How did we free Milo?');contextTimes.push(performance.now()-contextStart);contextBytes=Buffer.byteLength(JSON.stringify(context));
  }
  results.push({version,count,representation,bytes:Buffer.byteLength(JSON.stringify(sample)),replay:summary(replayTimes),context:summary(contextTimes),contextBytes,worldHash,memoryHash});
 }
}
console.log(JSON.stringify({method:'Three full validated local replays and context builds per synthetic history/representation. Historical v4, current v11, Heart v15. No network or player data. Wall clock includes other local work; not provider latency or a p95.',results},null,2));
