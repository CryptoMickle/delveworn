/** Local synthetic journal cost; does not send API requests or read player saves. */
import {newLivingSave,restoreSave} from '../../app/living-dungeon/journey/engine';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
import {effect,proposal} from '../fixtures/journey';
const results=[];
for(const count of [120,500,1000]) {
 const save=newLivingSave();
 save.entries=Array.from({length:count},(_,i)=>({proposal:proposal([effect({kind:'say',target:'milo',text:`The map marks corridor ${i%50}. Let us keep checking the way ahead.`})]),roll:0}));
 const packed=compactSave(save),times=[];
 for(let i=0;i<5;i++){const start=performance.now();const w=restoreSave(packed);if(w?.turn!==count)throw new Error('Replay mismatch');times.push(performance.now()-start);}
 times.sort((a,b)=>a-b);
 results.push({turns:count,rawBytes:Buffer.byteLength(JSON.stringify(save)),packedBytes:Buffer.byteLength(JSON.stringify(packed)),replayMedianMs:Math.round(times[2]),replayMaxMs:Math.round(times.at(-1)!)});
}
console.log(JSON.stringify({method:'Five local full validated replays per synthetic journal; this is not concurrent API capacity.',results},null,2));
