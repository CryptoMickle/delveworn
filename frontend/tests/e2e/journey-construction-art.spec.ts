import {test,expect,type Page} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {craftSave,buildScreen,buildLure} from '../fixtures/craft-sequence';
import {placementStep} from '../fixtures/object-placement';
import {reportSave} from '../fixtures/report-delivery';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,closePanel,actionStarted} from './journey-navigation';
const room=(page:Page)=>page.getByLabel('The room as it is now');
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
async function seed(page:Page,save:Save){
 await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'art-main-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
 await page.goto('/living-dungeon/learn');await expect(room(page)).toBeVisible();
}
async function replacePractice(page:Page,save:Save){await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key:GUIDE_SAVE_KEY,save});await page.reload();await expect(room(page)).toBeVisible();}
for(const n of [0,2])for(const shape of ['screen','lure','lever'] as const)test(`${shape} has the same visible artwork through construction, inspection and damage in room ${n+1}`,async({page},info)=>{
 const plan=shape==='screen'?buildScreen(n?'witness':'gary'):shape==='lure'?buildLure(n?'archive-door':'door'):p([e({kind:'craft',materials:['planks','bell'],name:'Improvised lever',traits:['wooden','metal','tool','portable'],text:'Metal fixed to a wooden shaft.',place:'player'}),e({kind:'place',target:'$craft:1',name:'near',materials:['milo']})]);
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:plan,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 let initial=craftSave(n);
 if(n===0){initial=placementStep(craftSave(1),p([e({kind:'move',target:'hammer',place:'player'})]));initial=placementStep(initial,travelProposal(restoreSave(initial)!,0));}
 await seed(page,initial);await compose(page,plan.understanding);await actionStarted(page);
 const playback=page.getByLabel('Room playback');await playback.getByRole('button',{name:'Pause',exact:true}).click();
 for(let i=0;i<35&&!await room(page).locator('[data-room-event="craft"]').count();i++)await playback.getByRole('button',{name:'Next',exact:true}).click();
 await expect(room(page).locator(`[data-room-event="craft"] [data-prop-shape="${shape}"]`)).toBeVisible();await room(page).screenshot({path:info.outputPath('built.png')});
 await finishAction(page);await closePanel(page);
 const save=JSON.parse((await raw(page))!) as Save,w=restoreSave(save)!,item=w.things.find(t=>t.id.startsWith('made-'))!;
 const prop=room(page).getByRole('button',{name:`Inspect ${item.name}`,exact:true});await expect(prop.locator(`[data-prop-shape="${shape}"]`)).toBeVisible();await room(page).screenshot({path:info.outputPath('placed.png')});
 await prop.scrollIntoViewIfNeeded();const box=(await prop.boundingBox())!;
 if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
 else await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
 const choice=page.getByRole('group',{name:'Choose what to inspect',exact:true});
 if(await choice.isVisible())await choice.getByRole('button',{name:`Inspect ${item.name}`,exact:true}).click();
 const portrait=page.getByRole('img',{name:item.name,exact:true});await expect(portrait.locator(`[data-prop-shape="${shape}"]`)).toBeVisible();await portrait.screenshot({path:info.outputPath('inspection.png')});await closePanel(page);
 const saved=await raw(page);await page.reload();await expect(prop.locator(`[data-prop-shape="${shape}"]`)).toBeVisible();expect(await raw(page)).toBe(saved);
 const broken=placementStep(save,p([e({kind:'tag',target:item.id,tag:'broken',enabled:true})]));await replacePractice(page,broken);await expect(prop.locator(`[data-prop-shape="${shape}"][data-prop-condition="broken"]`)).toBeVisible();await room(page).screenshot({path:info.outputPath('broken.png')});
 const consumed=placementStep(broken,p([e({kind:'consume',target:item.id})]));await replacePractice(page,consumed);await expect(prop).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('art-main-preserved');
});
test('compact report status keeps the delivery warning visible and details accessible',async({page},info)=>{
 await seed(page,reportSave(true));const report=page.getByRole('region',{name:'Report delivery'}),summary=report.locator('summary'),details=report.locator('details');
 await expect(summary).toContainText('Delivery next turn');await expect(details).not.toHaveAttribute('open','');await expect(report.getByRole('button',{name:'Wait and watch'})).not.toBeVisible();
 const box=(await report.boundingBox())!;expect(box.height).toBeLessThanOrEqual(74);await page.screenshot({path:info.outputPath('compact-report.png'),fullPage:true});
 const saved=await raw(page);await summary.click();for(const name of ['Inspect the Witness','Wait and watch'])expect((await report.getByRole('button',{name,exact:true}).boundingBox())!.height).toBeGreaterThanOrEqual(44);
 await expect(report).toContainText('next uninterrupted turn');await report.getByRole('button',{name:'Inspect the Witness'}).click();await expect(page.getByRole('heading',{name:'The Witness',exact:true})).toBeVisible();await closePanel(page);expect(await raw(page)).toBe(saved);
 await page.reload();await expect(summary).toContainText('Delivery next turn');expect(await raw(page)).toBe(saved);
 await page.evaluate(()=>document.documentElement.style.fontSize='200%');await summary.evaluate(el=>el.scrollIntoView({block:'center'}));await summary.click();await expect(report.getByRole('button',{name:'Wait and watch'})).toBeVisible();await summary.click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path:info.outputPath('large-text-report.png')});
 await page.evaluate(()=>document.documentElement.style.fontSize='');
 if(info.project.name.includes('iphone')){await page.setViewportSize({width:844,height:390});await expect(summary).toContainText('Delivery next turn');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path:info.outputPath('landscape-report.png')});}
 await summary.click();await report.getByRole('button',{name:'Wait and watch'}).click();await finishAction(page);await closePanel(page);await expect(report).not.toBeVisible();
 const after=restoreSave(JSON.parse((await raw(page))!))!;expect(after.reports.some(r=>r.status==='sent')).toBe(true);expect(after.turn).toBe(restoreSave(JSON.parse(saved!))!.turn+1);
});
