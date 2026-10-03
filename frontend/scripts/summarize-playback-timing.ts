import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
type Measurement={record:number;project:string;calculatedPlaybackMs:number;measuredPlaybackMs:number;worldHash:string;[key:string]:unknown};
const [beforeFile,afterDirectory]=process.argv.slice(2);
if(!beforeFile||!afterDirectory)throw new Error('Usage: tsx scripts/summarize-playback-timing.ts baseline.json browser-output-directory');
const baseline=JSON.parse(readFileSync(beforeFile,'utf8')).measurements as Measurement[];
const files=(directory:string):string[]=>readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?files(join(directory,entry.name)):entry.name==='timing.json'?[join(directory,entry.name)]:[]);
const measurements=files(afterDirectory).map(path=>JSON.parse(readFileSync(path,'utf8')) as Measurement).sort((a,b)=>a.project.localeCompare(b.project)||a.record-b.record);
const comparisons=measurements.flatMap(current=>{
 const reference=baseline.find(b=>b.record===current.record);if(!reference)return [];
 const sameDevice=reference.project===current.project;
 return [{record:current.record,project:current.project,calculatedBeforeMs:reference.calculatedPlaybackMs,calculatedAfterMs:current.calculatedPlaybackMs,calculatedReductionPercent:100*(1-current.calculatedPlaybackMs/reference.calculatedPlaybackMs),measuredBeforeMs:sameDevice?reference.measuredPlaybackMs:null,measuredAfterMs:current.measuredPlaybackMs,measuredReductionPercent:sameDevice?100*(1-current.measuredPlaybackMs/reference.measuredPlaybackMs):null,sameWorld:current.worldHash===reference.worldHash}];
});
console.log(JSON.stringify({paidCalls:0,measurement:'Browser DOM timings with existing captured or synthetic proposals and mocked network; no human thinking or audible voice. Baseline comparison only on the same browser project. Calculated schedules are separate from browser observations.',measurements,comparisons},null,2));
