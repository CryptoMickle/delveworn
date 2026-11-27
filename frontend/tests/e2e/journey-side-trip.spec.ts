import {writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {restoreSave,SAVE_KEY,GUIDE_SAVE_KEY,type Save} from '../../app/living-dungeon/journey/engine';
import {SIDE_SAVE_KEY,newSideSave} from '../../app/living-dungeon/journey/side-trip';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,travelTo,openPanel,closePanel,onPhone} from './journey-navigation';
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),SIDE_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function setup(page:Page,save:Save=newSideSave()){
 await page.addInitScript(({key,main,guide,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'side-trip-main-preserved');localStorage.setItem(guide,'side-trip-guide-preserved');},{key:SIDE_SAVE_KEY,main:SAVE_KEY,guide:GUIDE_SAVE_KEY,save});
 await page.goto('/living-dungeon/side-trip');await expect(page.getByRole('group',{name:/^Room floor/})).toBeVisible();
}
async function preserved(page:Page){expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('side-trip-main-preserved');expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBe('side-trip-guide-preserved');}
test('optional supplies come back with the party; the original journey and practice remain untouched',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
 const action=b.text.includes('key')?p([e({kind:'move',target:'supply-key',place:'player'})]):b.text.includes('hatch')?p([e({kind:'tag',target:'supply-hatch',tag:'open',enabled:true})]):p([e({kind:'move',target:'spare-cord',place:'player'})]);
 return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await setup(page);await expect(page.getByRole('button',{name:/^Inspect Supply hatch(?: |$)/})).toBeVisible();
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('stores-side-hatch.png')});
 await compose(page,'Take the supply key.');await finishAction(page);await compose(page,'Open the supply hatch.');await finishAction(page);
 await travelTo(page,'Visit the supply alcove');await finishAction(page);expect((await world(page)).room).toBe(5);
 await expect(page.getByRole('button',{name:/^Inspect Hatch to Kevin’s stores(?: |$)/})).toBeVisible();
 if(onPhone(page))await expect(page.getByRole('button',{name:/^Open journey/})).toHaveText('Detour');
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('supply-alcove.png')});
 await compose(page,'Take the spare cord.');await finishAction(page);
 await openPanel(page,'travel');await expect(page.getByRole('button',{name:'Leave for the surface',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Go to The Listening Archive',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Return to Kevin’s Stores',exact:true}).click();await finishAction(page);expect((await world(page)).room).toBe(1);expect((await world(page)).things.find(t=>t.id==='spare-cord')!.place).toBe('player');
 const saved=await raw(page);await page.reload();await expect(page.getByRole('group',{name:/^Room floor/})).toBeVisible();expect(await raw(page)).toBe(saved);
 await travelTo(page,'Visit the supply alcove');await finishAction(page);expect((await world(page)).things.filter(t=>t.id==='spare-cord')).toHaveLength(1);await expect(page.getByRole('button',{name:/^Inspect Coil of spare cord(?: |$)/})).toHaveCount(0);
 await preserved(page);expect(errors).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('the hatch destination stays legible with large text and landscape',async({page},info)=>{
 await setup(page);await page.addStyleTag({content:'html{font-size:200%!important}'});
 const hatch=page.getByRole('button',{name:/^Inspect Supply hatch(?: |$)/});
 const destination=page.getByRole('region',{name:'Passage destinations'}).getByRole('button',{name:'Go to The Supply Alcove',exact:true});
 await hatch.click();await expect(page.getByRole('heading',{name:'Supply hatch',exact:true})).toBeVisible();
 await expect(destination).toBeDisabled();await expect(destination).toHaveAccessibleDescription(/needs Kevin’s supply key/i);
 await destination.scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('side-trip-large-text.png'),fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await closePanel(page);await page.setViewportSize({width:812,height:375});await hatch.click();
 await expect(destination).toBeDisabled();await destination.scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('side-trip-landscape.png'),fullPage:true});await preserved(page);
});
test('real Tilly reads the side connection, opens the hatch and remembers carried supplies on return',async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=='1'||info.project.name!=='small-iphone-webkit','Authorized live AI in separate practice only.');test.setTimeout(240_000);await setup(page);
 async function ask(words:string,label:string){const response=page.waitForResponse(r=>r.url().endsWith('/api/living-dungeon/journey')&&r.request().method()==='POST');await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(label+'.json'),JSON.stringify(reply,null,2));expect(reply.source).toBe('ai');expect(reply.proposal.status).toBe('ready');return reply;}
 await ask('Take Kevin’s available supply key into my satchel. Do not make a new promise or ask for permanent ownership.','key');await finishAction(page);expect((await world(page)).things.find(t=>t.id==='supply-key')!.place).toBe('player');
 await ask('Use that supply key to open the locked supply hatch. Stay in this room for now.','open-hatch');await finishAction(page);expect((await world(page)).things.find(t=>t.id==='supply-hatch')!.tags).toContain('open');
 await travelTo(page,'Visit the supply alcove');await finishAction(page);
 await ask('Take the coil of spare cord into my satchel, leaving the other supplies here.','take-cord');await finishAction(page);expect((await world(page)).things.find(t=>t.id==='spare-cord')!.place).toBe('player');
 await travelTo(page,'Return to Kevin’s Stores');await finishAction(page);const turn=(await world(page)).turn;
 const recall=await ask('Tilly, what did we bring back from the alcove, and can we go back for the fabric? Explain only.','recall');expect(recall.proposal.effects.every((e:{kind:string})=>e.kind==='reflect')).toBe(true);expect((await world(page)).turn).toBe(turn);await page.screenshot({path:info.outputPath('live-side-trip-recall.png'),fullPage:true});await preserved(page);
});
