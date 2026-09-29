import type {Page} from '@playwright/test';
export type VoiceStage = 'send'|'cancel'|'retry-audio'|'transcribe:start'|'transcribe:headers'|'transcribe:ready'|'journey:start'|'journey:headers'|'journey:ready'|'speak:start'|'speak:headers'|'speak:first-chunk'|'speak:done'|'save'|'room:paint'|'audio:first-block'|'audio:first-sound'|'audio:finished';
export type VoiceEvent = {stage:VoiceStage;ms:number;status?:number;serverTiming?:string;attempts?:number;audioState?:string};
export type VoiceChain = {id:number;events:VoiceEvent[];blocks:number;ended:number};
type Probe = {chains:VoiceChain[]};

/** Test-only clock. No transcript, prompt, journal contents or audio samples are recorded. */
export async function installVoiceTiming(page:Page,audio:Buffer){
 await page.addInitScript(({base64,key,main,expanded})=>{
  localStorage.setItem(main,'voice-timing-main-preserved');localStorage.setItem(expanded,'voice-timing-expanded-preserved');
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
  const probe:Probe={chains:[]};Object.assign(window,{voiceTiming:probe});
  let active:VoiceChain|undefined,origin=0,speech:VoiceChain|undefined;
  const starts=new WeakMap<VoiceChain,number>();
  const stamp=(chain:VoiceChain|undefined,stage:VoiceStage,details:Omit<VoiceEvent,'stage'|'ms'>={},at=performance.now())=>{
   if(chain&&chain.events.length<80)chain.events.push({stage,ms:Math.round((at-(starts.get(chain)??origin))*10)/10,...details});
  };
  document.addEventListener('click',event=>{
   const button=(event.target as Element|null)?.closest('button');const label=button?.getAttribute('aria-label')??button?.textContent?.trim();
   if(label==='Send to Tilly'){origin=performance.now();active={id:probe.chains.length+1,events:[],blocks:0,ended:0};starts.set(active,origin);probe.chains.push(active);stamp(active,'send');}
   if(label==='Cancel'||label==='Close Tilly’s voice conversation')stamp(active,'cancel');
   if(label==='Hear reply again'||label==='Listen')stamp(active,'retry-audio');
  },true);
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}});
  class Recorder{
   static isTypeSupported(){return true;}state='inactive';mimeType='audio/wav';
   ondataavailable?:(event:{data:Blob})=>void;onstop?:()=>void;
   start(){this.state='recording';}
   stop(){this.state='inactive';queueMicrotask(()=>{this.ondataavailable?.({data:new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],{type:this.mimeType})});this.onstop?.();});}
  }
  Object.defineProperty(window,'MediaRecorder',{configurable:true,value:Recorder});
  const original=window.fetch.bind(window);
  window.fetch=async(url,init)=>{
   const match=String(url).match(/^\/api\/living-dungeon\/(transcribe|journey|speak)$/);if(!match)return original(url,init);
   const endpoint=match[1] as 'transcribe'|'journey'|'speak',chain=active;
   stamp(chain,`${endpoint}:start`);if(endpoint==='speak')speech=chain;
   const response=await original(url,init);
   const serverTiming=response.headers.get('server-timing')?.split(',').map(s=>s.trim()).filter(s=>/^[a-z_0-9]+;dur=\d+(\.\d+)?$/.test(s)).join(', ');
   const attempts=Number(response.headers.get('x-voice-attempts'));
   stamp(chain,`${endpoint}:headers`,{status:response.status,...(serverTiming?{serverTiming}:{}),...(attempts?{attempts}:{})});
   if(endpoint!=='speak'){
    const json=response.json.bind(response);response.json=async()=>{const result=await json();stamp(chain,`${endpoint}:ready`);return result;};
   }else if(response.ok&&response.body){
    const reader=response.body.getReader();let first=true;
    return new Response(new ReadableStream<Uint8Array>({async pull(output){try{const part=await reader.read();if(part.done){stamp(chain,'speak:done');output.close();}else{if(first){stamp(chain,'speak:first-chunk');first=false;}output.enqueue(part.value);}}catch(error){output.error(error);}},cancel(reason){return reader.cancel(reason);}}),{status:response.status,headers:response.headers});
   }
   return response;
  };
  const setItem=Storage.prototype.setItem;
  Storage.prototype.setItem=function(name,value){setItem.call(this,name,value);if(this===localStorage&&name===key)stamp(active,'save');};
  let paintedChain=0;
  const observer=new MutationObserver(()=>{
   const chain=active,playback=document.querySelector('[aria-label="Room playback"]');
   if(!chain||chain.id===paintedChain||!chain.events.some(e=>e.stage==='save')||!playback?.getBoundingClientRect().height)return;
   paintedChain=chain.id;requestAnimationFrame(()=>requestAnimationFrame(()=>stamp(chain,'room:paint')));
  });
  observer.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label']});
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   const chain=speech,buffer=this.buffer;
   if(chain&&buffer&&buffer.length>1){
    chain.blocks++;const at=performance.now()+Math.max(0,(args[0]??this.context.currentTime)-this.context.currentTime)*1000;
    if(!chain.events.some(e=>e.stage==='audio:first-block'))stamp(chain,'audio:first-block',{audioState:this.context.state},at);
    if(!chain.events.some(e=>e.stage==='audio:first-sound')){
     const index=buffer.getChannelData(0).findIndex(sample=>Math.abs(sample)>.005);
     if(index>=0)stamp(chain,'audio:first-sound',{audioState:this.context.state},at+index/buffer.sampleRate/this.playbackRate.value*1000);
    }
    this.addEventListener('ended',()=>{chain.ended++;if(chain.blocks===chain.ended)stamp(chain,'audio:finished');},{once:true});
   }
   return start.apply(this,args);
  };
 },{base64:audio.toString('base64'),key:'delveworn:journey-tutorial:v1',main:'delveworn:journey:v1',expanded:'delveworn:journey-expanded:v1'});
}
export const voiceTimings=(page:Page)=>page.evaluate(()=>(window as unknown as {voiceTiming:Probe}).voiceTiming.chains);
export function summarizeVoice(chain:VoiceChain){
 const at=(stage:VoiceStage)=>chain.events.find(e=>e.stage===stage)?.ms;
 const difference=(end:VoiceStage,start:VoiceStage)=>at(end)!-at(start)!;
 return {chain:chain.id,sendToRoomMs:at('room:paint')??null,sendToFirstScheduledSoundMs:at('audio:first-sound')??null,transcriptionMs:difference('transcribe:ready','transcribe:start'),interpretationMs:difference('journey:ready','journey:start'),speechRequestToFirstScheduledSoundMs:difference('audio:first-sound','speak:start'),audioWasRunning:chain.events.find(e=>e.stage==='audio:first-sound')?.audioState==='running',requests:{transcription:chain.events.filter(e=>e.stage==='transcribe:start').length,interpretation:chain.events.filter(e=>e.stage==='journey:start').length,speech:chain.events.filter(e=>e.stage==='speak:start').length},commits:chain.events.filter(e=>e.stage==='save').length};
}
