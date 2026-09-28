import {test,expect,type Page} from '@playwright/test';
import history from '../fixtures/journey-v10-spacing.json';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../../app/living-dungeon/journey/navigation';
import {crowdingAt} from '../../app/living-dungeon/journey/approach-spacing';
import {reportSave} from '../fixtures/report-delivery';
import {compose,actionStarted,finishAction,closePanel} from './journey-navigation';
const room=(p:Page)=>p.getByLabel('The room as it is now');
const raw=(p:Page)=>p.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
async function seed(page:Page,save:Save){await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'spacing-main-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});await page.goto('/living-dungeon/learn');await expect(room(page)).toBeVisible();}
for(const [name,reduced] of [['gary-lure',false],['witness-lure',false],['gary-lure',true]] as const)test(`${name} remains separated after ${reduced?'reduced motion':'pause and replay'}`,async({page},info)=>{
 const h=history.find(f=>f.name===name)!,save=h.save as Save,last=save.entries.at(-1)!;if(!('proposal'in last))throw Error('Missing proposal');
 if(reduced)await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/living-dungeon/journey',r=>{const b=r.request().postDataJSON(),w=restoreSave(b.save)!;return r.fulfill({json:{source:'ai',proposal:last.proposal,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 const before={...save,entries:save.entries.slice(0,-1)};await seed(page,before);expect(await raw(page)).toBe(JSON.stringify(before));
 await compose(page,last.proposal.understanding);await actionStarted(page);
 if(!reduced){const controls=page.getByLabel('Room playback');await controls.getByRole('button',{name:'Pause',exact:true}).click();await page.screenshot({path:info.outputPath('paused.png')});}
 await finishAction(page);await closePanel(page);
 const saved=(await raw(page))!,up=JSON.parse(saved)as Save,w=restoreSave(up)!,id=name==='gary-lure'?'gary':'witness',feet=()=>room(page).locator(`[data-person-id="${id}"]`).evaluate(el=>({left:parseFloat((el as HTMLElement).style.left),top:parseFloat((el as HTMLElement).style.top)}));
 expect(up.spacingEntries).toBe(before.entries.length);expect(up.entries.slice(0,before.entries.length)).toEqual(before.entries);
 expect(crowdingAt(w,id,roomLayout(w).pointFor(id))).toBeLessThan(.08);
 await expect.poll(async()=>floorDistance(await feet(),roomLayout(w).pointFor(id))).toBeLessThan(.001);
 await room(page).screenshot({path:info.outputPath('separated.png')});
 await page.getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(saved);
 await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(saved);expect(floorDistance(await feet(),roomLayout(w).pointFor(id))).toBeLessThan(.001);
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('spacing-main-preserved');
});
test('200 percent mobile text wraps whole buttons and keeps final report controls above the dock',async({page},info)=>{
 await page.setViewportSize({width:320,height:568});await seed(page,reportSave(true));await page.evaluate(()=>document.documentElement.style.fontSize='200%');
 const dock=page.getByRole('navigation',{name:'Room actions'}),report=page.getByRole('region',{name:'Report delivery'});
 for(const size of [{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(size);
  for(const name of ['Things','Journal']){const b=dock.getByRole('button',{name,exact:true});await expect(b).toBeInViewport({ratio:1});expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);expect(await b.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect().height<parseFloat(getComputedStyle(el).fontSize)*1.8;})).toBe(true);}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await expect.poll(async()=>page.locator('main').evaluate(el=>parseFloat((el as HTMLElement).style.getPropertyValue('--action-dock-height')))).toBeGreaterThanOrEqual((await dock.boundingBox())!.height-1);
  const details=report.locator('details');if(!await details.getAttribute('open').then(v=>v!==null))await report.locator('summary').click();
  const action=report.getByRole('button',{name:'Wait and watch'});await action.scrollIntoViewIfNeeded();await expect(action).toBeInViewport({ratio:1});
  const a=(await action.boundingBox())!,d=(await dock.boundingBox())!;expect(a.y+a.height).toBeLessThanOrEqual(d.y+1);
  await page.screenshot({path:info.outputPath(`large-text-${size.width}.png`)});
 }
 const saved=await raw(page);await dock.getByRole('button',{name:'Write to Tilly',exact:true}).click();const draft=page.getByLabel('Describe your action and what you hope it will do.');await draft.fill('Ask the Witness about this report.');
 await page.setViewportSize({width:320,height:568});await expect(draft).toHaveValue('Ask the Witness about this report.');await closePanel(page);expect(await raw(page)).toBe(saved);
});
