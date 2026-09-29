import {test,expect,type Page} from '@playwright/test';
import recorded from '../fixtures/selective-report-dialogue.json';
import {screenReportSave,reopenConduit} from '../fixtures/selective-reports';
import {reportFire} from '../fixtures/report-delivery';
import {open,wait} from '../fixtures/journey';
import {restoreSave,echoKnowledge,SAVE_KEY,GUIDE_SAVE_KEY,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {compose,finishAction,closePanel,openPanel,travelTo,onPhone} from './journey-navigation';
const raw=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
const read=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const room=(page:Page)=>page.getByLabel('The room as it is now');
test('a stopped screen report stays stopped after reopening, and Echo learns only the later delivered fire',async({page},info)=>{
 test.setTimeout(240000);const save=screenReportSave();
 await page.addInitScript(({save,key,other})=>{
  if(!sessionStorage.getItem('selective-seeded')){localStorage.setItem(key,JSON.stringify(save));for(const k of other)localStorage.setItem(k,'preserved-'+k);sessionStorage.setItem('selective-seeded','yes');}
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{save,key:GUIDE_SAVE_KEY,other:[SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY]});
 const actions=new Map<string,Proposal>([[recorded[0].text,recorded[0].proposal as Proposal],[recorded[1].text,recorded[1].proposal as Proposal],['Reopen the conduit.',reopenConduit],['Light the loose archive boards.',reportFire],['Wait a turn.',wait],['Open the gate.',open('archive-door')]]);
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:actions.get(b.text),revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/learn');await expect(room(page)).toBeVisible();
 await compose(page,recorded[0].text);await finishAction(page);await closePanel(page);expect(echoKnowledge(await read(page))).toEqual([]);
 await compose(page,'Reopen the conduit.');await finishAction(page);expect((await read(page)).reports.find(r=>r.kind==='construction')!.status).toBe('stopped');
 await compose(page,'Light the loose archive boards.');await finishAction(page);
 for(let n=0;n<16&&!echoKnowledge(await read(page)).includes('fire');n++){await compose(page,'Wait a turn.');await finishAction(page);}
 let w=await read(page);expect(echoKnowledge(w)).toEqual(['fire']);expect(w.reports.find(r=>r.kind==='construction')!.status).toBe('stopped');
 await compose(page,'Open the gate.');await finishAction(page);await travelTo(page,'Go to Echo’s Threshold');await finishAction(page);await closePanel(page);
 await expect(page.getByLabel('Echo’s preparations')).toContainText('Smoke-proof');await expect(page.getByLabel('Echo’s preparations')).not.toContainText('Screens');
 await room(page).screenshot({path:info.outputPath('echo-knows-fire.png')});
 w=await read(page);const reports=w.reports,turn=w.turn;
 await compose(page,recorded[1].text);await finishAction(page);
 expect((await read(page)).turn).toBe(turn);expect((await read(page)).reports).toEqual(reports);
 await closePanel(page);
 if(onPhone(page))await page.getByRole('button',{name:'Room outcome',exact:true}).click();
 else await page.getByRole('button',{name:'Full details',exact:true}).click();
 const reply=page.locator('details[open]').getByText('Tilly: “Echo received only the fire report; the screen report was stopped. A rope-and-bell lure away from the gate could draw him aside.”',{exact:true});
 await reply.scrollIntoViewIfNeeded();await expect(reply).toBeInViewport();
 await page.screenshot({path:info.outputPath('grounded-advice.png'),fullPage:!onPhone(page)});
 await closePanel(page);const saved=await raw(page);await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(saved);
 await openPanel(page,'journal');const knowledge=page.getByRole('region',{name:'What Echo knows'});await knowledge.scrollIntoViewIfNeeded();await expect(knowledge).toContainText('Fire: Echo is prepared for smoke');await expect(knowledge).not.toContainText('Construction: Echo is prepared');
 await expect(knowledge.locator('p').filter({hasText:'You built Cloth screen.'})).toContainText('Stopped');await expect(knowledge.locator('p').filter({hasText:'You lit Archive shelving boards.'})).toContainText('Delivered');
 await page.screenshot({path:info.outputPath('delivered-versus-stopped.png'),fullPage:!onPhone(page)});
 for(const k of [SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY])expect(await page.evaluate(k=>localStorage.getItem(k),k)).toBe('preserved-'+k);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
