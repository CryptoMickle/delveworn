import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../../app/living-dungeon/journey/navigation';
import {writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
import {craftSave,buildLure} from '../fixtures/craft-sequence';
import {placementStep,placePlan} from '../fixtures/object-placement';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,closePanel} from './journey-navigation';
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const read=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function setup(page:Page,room=0,roll=50){
 const plan={...buildLure(room===0?'door':'archive-door'),understanding:'Distract the guard with a homemade lure.'};
 let save=placementStep(craftSave(room),plan,roll);
 save.entries.push(...Array.from({length:50},()=>({walk:{left:18,top:80}})));save=compactSave(save);
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'continuation-main-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 await page.goto('/living-dungeon/learn');await expect(scene(page)).toBeVisible();return restoreSave(save)!;
}
const checkSave=async(page:Page)=>{expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('continuation-main-preserved');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);};
async function mock(page:Page,plans:Proposal[]){let index=0;await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plans[index++],revision:w.turn,runId:w.runId,requestId:b.requestId}});});}

test('continue places and rings the already-built lure after archive packing and reload',async({page},info)=>{
 const before=await setup(page),item=before.things.find(t=>t.name==='Bell lure')!;
 await mock(page,[p([e({kind:'place',target:item.id,name:'near',materials:['door']}),e({kind:'trigger',target:item.id})],{risk:'uncertain'})]);
 await page.reload();await compose(page,'Fortsett.');await finishAction(page);await closePanel(page);
 const w=await read(page);expect(w.turn).toBe(before.turn+2);expect(w.room).toBe(0);expect(w.lastSound?.source).toBe(item.id);expect(w.things.filter(t=>t.name==='Bell lure')).toHaveLength(1);
 await expect(scene(page).getByRole('button',{name:'Inspect Bell lure',exact:true})).toBeVisible();await scene(page).screenshot({path:info.outputPath('continued-lure.png')});
 const stored=await raw(page);await page.getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(stored);await checkSave(page);
});
test('a correction places only; a later short request triggers only the same item',async({page},info)=>{
 const before=await setup(page,2,20),item=before.things.find(t=>t.name==='Bell lure')!;
 await mock(page,[placePlan(item.id,['milo']),p([e({kind:'trigger',target:item.id})],{risk:'uncertain'})]);
 await compose(page,'Nei, sett den ved Milo først. Ikke ring den ennå.');await finishAction(page);await closePanel(page);
 const corrected=await read(page);expect(corrected.turn).toBe(before.turn+1);expect(corrected.lastSound).toBeNull();expect(corrected.things.find(t=>t.id===item.id)!.position).not.toEqual(item.position);
 await scene(page).screenshot({path:info.outputPath('corrected-position.png')});await page.reload();await compose(page,'Ring den.');await finishAction(page);await closePanel(page);
 const w=await read(page);expect(w.turn).toBe(before.turn+2);expect(w.lastSound?.source).toBe(item.id);expect(w.things.filter(t=>t.name==='Bell lure')).toHaveLength(1);await checkSave(page);
});
for(const room of [0,2])test(`real AI follows the interrupted construction in room ${room+1}`,async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=='1'||!info.project.name.includes('iphone'),'Authorized isolated live AI test');test.setTimeout(180000);
 const before=await setup(page,room,room===0?50:20),item=before.things.find(t=>t.name==='Bell lure')!;
 const texts=room===0?['Fortsett.']:['Nei, sett den ved Milo først. Ikke ring den ennå.','Ring den.'];let sent=0;
 for(const [i,text] of texts.entries()){
  if(sent)await new Promise(r=>setTimeout(r,Math.max(0,12000-(Date.now()-sent))));
  const witnessBefore=room===2?roomLayout(await read(page)).pointFor('witness'):null;
  sent=Date.now();const response=page.waitForResponse(r=>r.url().endsWith('/api/living-dungeon/journey')&&r.request().method()==='POST');await compose(page,text);const reply=await(await response).json();
  await writeFile(info.outputPath(`reply-${i+1}.json`),JSON.stringify({text,reply},null,2));expect(reply.source).toBe('ai');expect(reply.proposal?.status).toBe('ready');
  const effects=reply.proposal.effects as Proposal['effects'];expect(effects.some(e=>e.kind==='craft'||e.kind==='travel')).toBe(false);
  const physical=effects.filter(e=>e.kind!=='say');
  if(room===0){expect(physical.map(e=>e.kind)).toEqual(['place','trigger']);expect(physical[0].materials).toEqual(['door']);}
  else if(i===0){expect(physical.map(e=>e.kind)).toEqual(['place']);expect(physical[0].materials).toEqual(['milo']);}
  else {expect(physical).toHaveLength(1);expect(['sound','trigger']).toContain(physical[0].kind);}
  expect(physical.every(e=>e.target===item.id)).toBe(true);await finishAction(page);await closePanel(page);
  const w=await read(page);expect(w.room).toBe(room);expect(w.things.filter(t=>t.name==='Bell lure')).toHaveLength(1);
  if(room===2&&i===0){expect(w.lastSound).toBeNull();await page.reload();}
  else expect(w.lastSound?.source).toBe(item.id);
  if(room===2&&i===1){expect(w.courier?.phase).toBe('distracted');expect(w.reports.some(r=>r.status==='pending')).toBe(true);expect(floorDistance(witnessBefore!,w.courier!.point)).toBeGreaterThan(1);expect(floorDistance(witnessBefore!,w.courier!.point)).toBeLessThanOrEqual(18.1);}
  await page.screenshot({path:info.outputPath(`live-${i+1}.png`),fullPage:true});
 }
 await checkSave(page);
});
