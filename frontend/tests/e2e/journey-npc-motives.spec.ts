import {writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave,type Save} from '../../app/living-dungeon/journey/engine';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {kevinSave,returnHammer} from '../fixtures/npc-motives';
import {compose,finishAction,openPanel} from './journey-navigation';
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function setup(page:Page,save:Save){
  await page.addInitScript(({key,main,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'npc-motives-main-preserved');},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save});
  await page.goto('/living-dungeon/learn');await expect(page.getByRole('group',{name:/^Room floor/})).toBeVisible();
}
test('Kevin’s offer appears after the real return, then visibly hands over a permanent thank-you gift',async({page},info)=>{
  await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:returnHammer,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
  await setup(page,kevinSave('repair'));await expect(page.getByLabel('Kevin’s thank-you offer')).toHaveCount(0);
  await compose(page,'Return Kevin’s hammer as promised.');await finishAction(page);
  await expect(page.getByLabel('Kevin’s thank-you offer')).toBeVisible();
  const turn=(await world(page)).turn;expect(itemOwner(await world(page),'hammer')).toBe('kevin');
  await page.getByRole('button',{name:'See his offer',exact:true}).click();await expect(page.getByRole('region',{name:'What matters to them'})).toBeVisible();
  await page.screenshot({path:info.outputPath('kevin-earned-offer.png'),fullPage:true});
  await page.getByRole('button',{name:'Accept the thank-you hammer',exact:true}).click();
  await expect(page.getByLabel('Room playback')).toBeVisible();await finishAction(page);
  expect((await world(page)).turn).toBe(turn+1);expect(itemOwner(await world(page),'hammer')).toBe('player');expect((await world(page)).things.find(t=>t.id==='hammer')!.place).toBe('player');
  expect((await world(page)).living!.debts.find(d=>d.person==='kevin')!.status).toBe('kept');
  await expect(page.getByLabel('Kevin’s thank-you offer')).toHaveCount(0);
  await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('kevin-handover.png')});
  await openPanel(page,'journal');await page.getByText('Important events',{exact:true}).click();await expect(page.getByRole('region',{name:'Journey memories'})).toContainText('His thanks for the supported ramp and your kept return promise.');
  const saved=await raw(page);await page.reload();expect(await raw(page)).toBe(saved);await expect(page.getByLabel('Kevin’s thank-you offer')).toHaveCount(0);
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('npc-motives-main-preserved');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('the thank-you offer stays readable with large text and needs no extra approval',async({page},info)=>{
  await setup(page,kevinSave());
  await page.addStyleTag({content:'html{font-size:200%!important}'});
  await page.getByRole('button',{name:'See his offer',exact:true}).click();
  const card=page.getByRole('region',{name:'What matters to them'});await expect(card).toBeVisible();
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await page.getByRole('button',{name:'Accept the thank-you hammer',exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('kevin-large-text.png'),fullPage:true});
  await page.getByRole('button',{name:'Accept the thank-you hammer',exact:true}).click();await finishAction(page);
  expect(itemOwner(await world(page),'hammer')).toBe('player');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('real AI explains Kevin’s offer, accepts it reliably, and remembers why the hammer is yours',async({page},info)=>{
  test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=='1'||info.project.name!=='small-iphone-webkit','Authorized opt-in live AI in isolated practice.');test.setTimeout(180_000);
  await setup(page,kevinSave());
  async function ask(words:string,label:string){
    const response=page.waitForResponse(r=>r.url().endsWith('/api/living-dungeon/journey')&&r.request().method()==='POST');
    await compose(page,words);const reply=await(await response).json();await writeFile(info.outputPath(label+'.json'),JSON.stringify(reply,null,2));
    expect(reply.source).toBe('ai');expect(reply.proposal.status).toBe('ready');return reply;
  }
  const question=await ask('Ask Kevin what his thank-you offer is for, but do not accept anything yet.','offer-explanation');
  expect(question.proposal.effects.every((e:{kind:string})=>e.kind==='say')).toBe(true);await finishAction(page);expect(itemOwner(await world(page),'hammer')).toBe('kevin');
  const turn=(await world(page)).turn;
  const acceptance=await ask('I accept Kevin’s thank-you offer of his spare hammer as a permanent gift.','acceptance');
  expect(acceptance.proposal.risk).toBe('safe');expect(acceptance.proposal.effects).toHaveLength(1);expect(acceptance.proposal.effects[0].name).toBe('thanks-gift');await finishAction(page);
  expect((await world(page)).turn).toBe(turn+1);expect(itemOwner(await world(page),'hammer')).toBe('player');
  const recall=await ask('Tilly, why did Kevin give me his hammer, and do I owe it back? Explain only, without doing anything.','recall');
  expect(recall.proposal.effects.every((e:{kind:string})=>e.kind==='reflect')).toBe(true);expect((await world(page)).turn).toBe(turn+1);expect((await world(page)).living!.gifts!.hammer.reason).toBe('ramp-and-return');
  await page.screenshot({path:info.outputPath('live-recall.png'),fullPage:true});expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('npc-motives-main-preserved');
});
