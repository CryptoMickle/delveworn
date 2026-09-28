import {writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {placementSave,placePlan} from '../fixtures/object-placement';
import {screened} from '../../app/living-dungeon/journey/living-world';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {compose,finishAction,closePanel} from './journey-navigation';
const read=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!;
async function setup(page:Page,room:number,plans:Proposal[]|null){
 const save=placementSave(room);
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'placement-main-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 if(plans)await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plans.shift(),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/learn');await expect(page.getByRole('group',{name:/^Room floor/})).toBeVisible();return save;
}
for(const room of [0,2])test(`precise screen placement is visible and survives reloading in room ${room+1}`,async({page},info)=>{
 const save=placementSave(room),w=restoreSave(save)!,screen=w.things.find(t=>t.tags.includes('barrier'))!,plan=placePlan(screen.id,['player',room===0?'gary':'witness'],'between');
 await setup(page,room,[plan]);await compose(page,`Set the screen between me and ${room===0?'Gary':'the Witness'}.`);await finishAction(page);await closePanel(page);
 const after=await read(page);expect(screened(after)).toBe(true);const pos=after.things.find(t=>t.id===screen.id)!.position!;
 const prop=page.getByRole('button',{name:`Inspect ${screen.name}`,exact:true});await expect(prop).toBeVisible();
 const style=await prop.getAttribute('style');expect(style).toContain(`left: ${pos.left}%`);expect(style).toContain(`top: ${pos.top}%`);
 await page.screenshot({path:info.outputPath(`placed-room-${room+1}.png`),fullPage:true});await prop.click();await expect(page.getByRole('heading',{name:screen.name,exact:true,level:3})).toBeVisible();
 await page.reload();await expect(prop).toBeVisible();expect((await read(page)).things.find(t=>t.id===screen.id)!.position).toEqual(pos);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('placement-main-preserved');
});

test('a floor-to-floor move carries the bell and leaves it at the same coordinates on phone and desktop',async({page},info)=>{
 const one=placePlan('bell',['door']),two=placePlan('bell',['milo']);await setup(page,0,[one,two]);
 for(const plan of [one,two]) {await compose(page,plan.understanding);await finishAction(page);await closePanel(page);}
 const w=await read(page),pos=roomLayout(w).pointFor('bell');const button=page.getByRole('button',{name:'Inspect Brass bell',exact:true});await expect(button).toBeVisible();expect(await button.getAttribute('style')).toContain(`left: ${pos.left}%`);
 await page.screenshot({path:info.outputPath('bell-beside-milo.png'),fullPage:true});
});

test('live AI grounds between and beside requests in actual room anchors',async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=='1'||!info.project.name.includes('iphone'),'Explicit authorized live AI practice only');test.setTimeout(180000);
 await setup(page,2,null);
 for(const [name,words,kind] of [['screen','Set the Cloaked screen on the floor between me and the Witness.','between'],['bell','Put the brass bell on clear floor beside the archive door. Do not ring it yet.','near']]) {
  const response=page.waitForResponse(r=>r.url().endsWith('/api/living-dungeon/journey')&&r.request().method()==='POST');await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(name+'.json'),JSON.stringify(reply,null,2));expect(reply.source).toBe('ai');expect(reply.proposal.status).toBe('ready');expect(reply.proposal.effects.some((e:{kind:string;name:string})=>e.kind==='place'&&e.name===kind)).toBe(true);await finishAction(page);await closePanel(page);
  if(name==='screen')expect(screened(await read(page))).toBe(true);
 }
 await page.screenshot({path:info.outputPath('live-placement.png'),fullPage:true});expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('placement-main-preserved');
});
