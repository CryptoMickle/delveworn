/** Alternate baseline/current replays to reduce local load bias. No network. */
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {newLivingSave} from '../../app/living-dungeon/journey/engine';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {readJourney,groundedContext} from '../../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
import {effect,proposal} from '../fixtures/journey';
async function main(){
 const root=process.env.LD_BASELINE_ROOT;if(!root)throw new Error('Provide a separate baseline checkout via LD_BASELINE_ROOT.');
 const baseline=await import(pathToFileURL(`${root}/app/living-dungeon/journey/journal-memory.ts`).href) as {readJourney:typeof readJourney;groundedContext:typeof groundedContext};
 const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
 const summary=(n:number[])=>({samples:n.map(Math.round),medianMs:Math.round([...n].sort((a,b)=>a-b)[Math.floor(n.length/2)]),maxMs:Math.round(Math.max(...n))});
 const results=[];
 for(const version of [4,11,15]) for(const count of [120,500,1000]) {
  const initial=version===15?newHeartSave():newLivingSave();initial.runId=`paired-v${version}-n${count}`;
  const save=compactSave({...version===4?{version:4 as const,runId:initial.runId,entries:[]}:initial,entries:Array.from({length:count},(_,i)=>({proposal:proposal([effect({kind:'say',target:'milo',text:`I remember corridor ${i%50}. Where does our map lead next?`})]),roll:i%100}))});
  const timings={before:[] as number[],after:[] as number[]};let expected='';
  for(let repeat=0;repeat<5;repeat++)for(const mode of repeat%2?['after','before'] as const:['before','after'] as const){
   const start=performance.now(),replay=(mode==='before'?baseline.readJourney:readJourney)(save);timings[mode].push(performance.now()-start);
   if(!replay)throw new Error('Replay rejected');
   const digest=hash({...replay,context:(mode==='before'?baseline.groundedContext:groundedContext)(replay.world,replay.memory,'How did we free Milo?')});
   if(expected&&expected!==digest)throw new Error(`State, memory or context changed: v${version} n${count}`);expected=digest;
  }
  results.push({version,count,before:summary(timings.before),after:summary(timings.after),worldMemoryContextHash:expected});
 }
 console.log(JSON.stringify({method:'Five alternating before/after local validated archived replays per case. Full world, journal and grounded context equal. Synthetic English conversations, varied rolls. No provider calls, capacity claim or p95.',results},null,2));
}
void main();
