import {test,expect,type Page} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY,SIDE_SCENARIO,EXPEDITION_SCENARIO,newSideSave} from '../../app/living-dungeon/journey/side-trip';
import {keyDepartureSave,escapeDebtSave,returnGaryKey} from '../fixtures/journey-departure';
import {compose,finishAction,openPanel,closePanel,onPhone} from './journey-navigation';
const activeKey=(page:Page)=>page.url().endsWith('/adventure')?EXPEDITION_SAVE_KEY:page.url().endsWith('/side-trip')?SIDE_SAVE_KEY:GUIDE_SAVE_KEY;
const slots={[SAVE_KEY]:'departure-main-preserved',[EXPEDITION_SAVE_KEY]:'departure-expanded-preserved',[GUIDE_SAVE_KEY]:'departure-guide-preserved',[SIDE_SAVE_KEY]:'departure-side-preserved'};
const raw=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),activeKey(page));
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function setup(page:Page,save:Save){
 const side=save.scenario===SIDE_SCENARIO,expanded=save.scenario===EXPEDITION_SCENARIO;
 const key=expanded?EXPEDITION_SAVE_KEY:side?SIDE_SAVE_KEY:GUIDE_SAVE_KEY;
 const protectedSlots=Object.fromEntries(Object.entries(slots).filter(([slot])=>slot!==key));
 await page.addInitScript(({key,save,protectedSlots})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));for(const [slot,value]of Object.entries(protectedSlots))localStorage.setItem(slot,value);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key,save,protectedSlots});
 await page.goto(expanded?'/living-dungeon/adventure':side?'/living-dungeon/side-trip':'/living-dungeon/learn');await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await expect(page.getByText(/saved data could not be read/)).toHaveCount(0);
}
async function preserved(page:Page){for(const [key,value]of Object.entries(slots))if(key!==activeKey(page))expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(value);}
const route=(page:Page,name:string)=>page.getByRole('group',{name:`Travel to ${name}`,exact:true});
test('leaving with Gary’s key shows the broken promise before one click executes travel',async({page},info)=>{
 await setup(page,keyDepartureSave());const before=await raw(page),turn=(await world(page)).turn;await openPanel(page,'travel');
 const next=route(page,'Kevin’s Stores');await expect(next).toContainText('Leaving now breaks a promise');await expect(next).toContainText('Return Gary’s key intact before leaving the Watch Room.');
 expect(await raw(page)).toBe(before);await expect(next.getByRole('button')).toHaveAccessibleDescription(/Return Gary’s key/);if(!onPhone(page))await next.scrollIntoViewIfNeeded();await expect(next).toBeInViewport({ratio:1});await next.screenshot({path:info.outputPath('key-departure.png')});await page.screenshot({path:info.outputPath('departure-screen.png')});
 await next.getByRole('button',{name:'Go to Kevin’s Stores',exact:true}).click();await finishAction(page);
 const after=await world(page);expect(after.room).toBe(1);expect(after.turn).toBe(turn+1);expect(after.agreements.find(a=>a.condition==='return-key')!.status).toBe('broken');expect(after.garyPermission).toBe(false);
 const saved=await raw(page);await page.reload();expect(await raw(page)).toBe(saved);await preserved(page);
});
test('returning the key removes the consequence and preserves the kept promise through departure',async({page})=>{
 await setup(page,keyDepartureSave());await openPanel(page,'travel');await expect(route(page,'Kevin’s Stores')).toContainText('Leaving now breaks a promise');await closePanel(page);
 await page.route('**/api/living-dungeon/journey',async r=>{const b=r.request().postDataJSON();await r.fulfill({json:{source:'ai',proposal:returnGaryKey,revision:restoreSave(b.save)!.turn,runId:b.save.runId,requestId:b.requestId}});});
 await compose(page,'Return Gary’s key.');await finishAction(page);await openPanel(page,'travel');await expect(route(page,'Kevin’s Stores')).not.toContainText('Leaving now breaks');
 const saved=await raw(page);await page.reload();await openPanel(page,'travel');expect(await raw(page)).toBe(saved);await expect(route(page,'Kevin’s Stores')).not.toContainText('Leaving now breaks');
 await route(page,'Kevin’s Stores').getByRole('button').click();await finishAction(page);expect((await world(page)).agreements.find(a=>a.condition==='return-key')!.status).toBe('kept');await preserved(page);
});
test('only the final exit warns about Kevin’s unpaid hammer loan',async({page},info)=>{
 await setup(page,escapeDebtSave());await openPanel(page,'travel');
 const final=route(page,'the surface');await expect(final).toContainText('Return Kevin’s spare hammer intact to Quartermaster Kevin before escaping.');await expect(route(page,'The Listening Archive')).not.toContainText('Leaving now breaks');
 await final.screenshot({path:info.outputPath('escape-debt.png')});await final.getByRole('button',{name:'Leave for the surface',exact:true}).click();await finishAction(page);
 expect((await world(page)).won).toBe(true);expect((await world(page)).living!.debts.find(d=>d.item==='hammer')!.status).toBe('broken');await preserved(page);
});
test('each route explains its own blocked passage instead of attributing the ramp to the alcove',async({page},info)=>{
 await setup(page,newSideSave());await openPanel(page,'travel');
 await expect(route(page,'The Listening Archive')).toContainText('Open this room’s onward gate before travelling.');await expect(route(page,'The Supply Alcove')).toContainText('Open the supply hatch before visiting the alcove.');
 await route(page,'The Supply Alcove').screenshot({path:info.outputPath('alcove-route.png')});await preserved(page);
});
