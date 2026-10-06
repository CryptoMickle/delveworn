import {writeFile} from "node:fs/promises";
import {test,expect,type Page} from "@playwright/test";
import {SAVE_KEY,GUIDE_SAVE_KEY,restoreSave} from "../../app/living-dungeon/journey/engine";
import {effect,proposal} from "../fixtures/journey";
import {compose,finishAction} from "./journey-navigation";
import {VOICE_SAMPLE_RATE} from "../../app/living-dungeon/journey/voice-audio";
type Started = {when:number;now:number;duration:number;length:number;first:number;last:number;ended:boolean;stopped:boolean};
type Probe = {texts:string[]; starts:Started[]; streams:ReadableStreamDefaultController<Uint8Array>[]; emit:(index:number,samples:number,end?:boolean)=>void};
const bubble=(page:Page)=>page.getByRole("complementary",{name:"Speak with Tilly"});
const metrics=(page:Page)=>page.evaluate(()=>{const p=(window as unknown as {playoutProbe:Probe}).playoutProbe;return {texts:p.texts,starts:p.starts};});
const emit=(page:Page,index:number,samples:number,end=false)=>page.evaluate(({index,samples,end})=>(window as unknown as {playoutProbe:Probe}).playoutProbe.emit(index,samples,end),{index,samples,end});
async function setup(page:Page,realSpeech=false){
 await page.addInitScript(({main,realSpeech,speechSampleRate})=>{
  localStorage.setItem(main,"voice-order-main-preserved");
  const probe:Probe={texts:[],starts:[],streams:[],emit(index,samples,end=false){const pcm=new Uint8Array(samples*2),view=new DataView(pcm.buffer);for(let i=0;i<samples;i++)view.setInt16(i*2,6000+index*2000,true);try{if(samples)probe.streams[index].enqueue(pcm);if(end)probe.streams[index].close();}catch{}}};
  Object.assign(window,{playoutProbe:probe});
  const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop,records=new WeakMap<AudioBufferSourceNode,Started>(),voiceContexts=new WeakSet<BaseAudioContext>();
  // Tilly unlocks her own context with one silent 24kHz sample. Game ambience
  // and effects use another context; keep them running outside the voice probe.
  AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.length===1&&this.buffer.numberOfChannels===1&&this.buffer.sampleRate===speechSampleRate)voiceContexts.add(this.context);if(voiceContexts.has(this.context)&&(this.buffer?.length??0)>1){const data=this.buffer!.getChannelData(0),record={when:args[0]??this.context.currentTime,now:this.context.currentTime,duration:data.length/this.buffer!.sampleRate/this.playbackRate.value,length:data.length,first:data[0],last:data.at(-1)!,ended:false,stopped:false};probe.starts.push(record);records.set(this,record);this.addEventListener("ended",()=>{record.ended=true;});}return start.apply(this,args);};
  AudioBufferSourceNode.prototype.stop=function(...args){const record=records.get(this);if(record)record.stopped=true;return stop.apply(this,args);};
  const original=window.fetch.bind(window);
  window.fetch=async(url,init)=>{if(String(url)!=="/api/living-dungeon/speak")return original(url,init);probe.texts.push(JSON.parse(String(init?.body)).text);if(realSpeech)return original(url,init);return new Response(new ReadableStream<Uint8Array>({start(c){probe.streams.push(c);}}),{headers:{"content-type":"audio/pcm"}});};
 },{main:SAVE_KEY,realSpeech,speechSampleRate:VOICE_SAMPLE_RATE});
 await page.route("**/api/living-dungeon/journey",route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:"ai",proposal:proposal([effect({target:"player",text:"Gary, are you hungry?"}),effect({target:"gary",text:"Yes. Very hungry."}),effect({target:"player",text:"Would cheese help?"}),effect({target:"gary",text:"Cheese would help."})]),requestId:b.requestId,runId:w.runId,revision:w.turn}});});
 await page.goto("/living-dungeon/learn");await compose(page,"Ask Gary about his hunger, then offer him cheese.");await finishAction(page);await page.getByRole("button",{name:"Speak with Tilly",exact:true}).click();await bubble(page).getByRole("button",{name:"Listen",exact:true}).click();await expect.poll(async()=>(await metrics(page)).texts.length).toBe(1);
 expect((await metrics(page)).texts[0]).not.toMatch(/(?:^|\s)(?:You|Gary):/);
}
test("spoken dialogue keeps question, answer and follow-up in the room's actual order",async({page})=>{
 await setup(page);const text=(await metrics(page)).texts[0];
 expect(text.indexOf("Gary, are you hungry?")).toBeLessThan(text.indexOf("Yes. Very hungry."));expect(text.indexOf("Yes. Very hungry.")).toBeLessThan(text.indexOf("Would cheese help?"));expect(text.indexOf("Would cheese help?")).toBeLessThan(text.indexOf("Cheese would help."));
 await emit(page,0,4800,true);await expect.poll(async()=>(await metrics(page)).starts.some(s=>s.ended)).toBe(true);
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe("voice-order-main-preserved");
});
test("small delayed packets buffer before the first word, then play in one continuous timeline",async({page},info)=>{
 await setup(page);const saved=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
 await emit(page,0,2400);await page.waitForTimeout(180);expect((await metrics(page)).starts).toHaveLength(0);
 await emit(page,0,12000);await expect.poll(async()=>(await metrics(page)).starts.length).toBe(1);
 for(let i=0;i<4;i++){await page.waitForTimeout(65);await emit(page,0,2400);}
 await emit(page,0,720,true);await expect.poll(async()=>(await metrics(page)).starts.every(s=>s.ended)).toBe(true);
 const recorded=await metrics(page);expect(recorded.starts.reduce((sum,s)=>sum+s.length,0)).toBe(24720);
 for(let i=1;i<recorded.starts.length;i++)expect(Math.abs(recorded.starts[i].when-recorded.starts[i-1].when-recorded.starts[i-1].duration)).toBeLessThan(.002);
 expect(recorded.starts.every(s=>s.first===6000/32768&&s.last===6000/32768)).toBe(true);expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(saved);
 await info.attach("audio-clock",{body:JSON.stringify(recorded,null,2),contentType:"application/json"});
});
test("cancelling a buffered reply cannot leak its first word into Listen again",async({page})=>{
 await setup(page);await emit(page,0,2400);await bubble(page).getByRole("button",{name:"Cancel voice",exact:true}).click();
 await bubble(page).getByRole("button",{name:"Listen",exact:true}).click();await expect.poll(async()=>(await metrics(page)).texts.length).toBe(2);
 await emit(page,0,24000,true);await emit(page,1,4800,true);await expect.poll(async()=>(await metrics(page)).starts.some(s=>s.ended)).toBe(true);
 const fresh=(await metrics(page)).starts.filter(s=>!s.stopped);expect(fresh).toHaveLength(1);expect(fresh[0].first).toBe(8000/32768);
});

test("real Marin speech keeps an uninterrupted audio clock from its buffered start",async({page},info)=>{
 test.skip(process.env.LIVING_REAL_SPEECH!=="true","Authorized opt-in synthesis of a fixed practice dialogue.");test.setTimeout(60_000);
 const timing:Record<string,string>[]=[];page.on("response",response=>{if(response.url().endsWith("/api/living-dungeon/speak"))timing.push({status:String(response.status()),...response.headers()});});
 await setup(page,true);await expect.poll(async()=>(await metrics(page)).starts.length,{timeout:30_000}).toBeGreaterThan(0);
 await expect.poll(async()=>(await metrics(page)).starts.every(s=>s.ended),{timeout:30_000}).toBe(true);
 await expect(bubble(page).getByRole("button",{name:"Listen",exact:true})).toBeEnabled();await expect(bubble(page).getByRole("alert")).toHaveCount(0);
 const recorded=await metrics(page),gaps=recorded.starts.slice(1).map((s,i)=>s.when-recorded.starts[i].when-recorded.starts[i].duration);
 expect(recorded.texts).toHaveLength(1);expect(recorded.starts.every(s=>!s.stopped)).toBe(true);expect(Math.max(0,...gaps)).toBeLessThan(.002);
 expect(recorded.starts.reduce((n,s)=>n+s.length,0)).toBeGreaterThan(24000);expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe("voice-order-main-preserved");
 expect(timing).toHaveLength(1);expect(timing[0]["x-voice-attempts"]).toMatch(/^[12]$/);expect(timing[0]["x-voice-phase"]).toBe("audio");expect(timing[0]["server-timing"]).toContain("voice_first_audio");
 await writeFile(info.outputPath("real-audio-clock.json"),JSON.stringify({...recorded,gaps,timing:timing.map(h=>({status:h.status,phases:h["server-timing"],attempts:h["x-voice-attempts"]}))},null,2));await page.screenshot({path:info.outputPath("real-readback.png")});
});
