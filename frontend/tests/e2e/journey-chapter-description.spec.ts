import {test,expect,type Page} from '@playwright/test';
import {restoreSave,HEART_SAVE_KEY,DEEPER_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,travelProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {heartSave} from '../fixtures/heart-journey';
import {expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,closePanel,openPanel,onPhone} from './journey-navigation';

const protectedSlots=Object.fromEntries([DEEPER_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY].map(key=>[key,`state-control-${key}`]));
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY);
const inspection=(page:Page,name:string)=>page.getByRole('heading',{name,exact:true}).locator('..');
async function snapshot(page:Page,name:string,path:string){
 if(onPhone(page))await page.screenshot({path});
 else await inspection(page,name).screenshot({path});
}
async function install(page:Page,save:Save){
 await page.addInitScript(({key,value,protectedSlots})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,value);
  for(const [slot,value]of Object.entries(protectedSlots))if(!localStorage.getItem(slot))localStorage.setItem(slot,value);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{key:HEART_SAVE_KEY,value:JSON.stringify(save),protectedSlots});
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON(),w=restoreSave(b.save)!,text=String(b.text).toLowerCase();let action:Proposal;
  if(text.includes('tongs'))action=p([e({kind:'move',target:'foundry-tongs',place:'player'})]);
  else if(text.includes('cool'))action=p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]);
  else if(text.includes('repair'))action=p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]);
  else if(text.includes('patch'))action=p([e({kind:'detach',target:'foundry-patch'})]);
  else if(text.includes('gift'))action=p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'});
  else if(text.includes('fit'))action=p([e({kind:'brace',target:'office-register',materials:['control-seal']})]);
  else if(text.includes('detach'))action=p([e({kind:'detach',target:'control-seal'})]);
  else if(text.includes('desk'))action=p([e({kind:'move',target:'control-seal',place:'table'})]);
  else throw new Error('Unexpected test request');
  return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});
 });
 await page.goto('/living-dungeon/heart');await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function preserved(page:Page){for(const [key,value]of Object.entries(protectedSlots))expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(value);}
async function inspect(page:Page,name:string){
 await closePanel(page);
 // Contact can put the adventurer in front of a machine. Use the player-facing
 // object list, which also reaches carried and connected materials.
 if(onPhone(page)){
  await openPanel(page,'things');
  await page.getByRole('dialog').getByRole('button').filter({has:page.locator('b').getByText(name,{exact:true})}).click();
 }else{
  const picker=page.getByLabel('Find a person or object');
  const value=await picker.locator('option').filter({hasText:`${name} —`}).getAttribute('value');
  await picker.selectOption(value!);
 }
 const panel=inspection(page,name);await expect(panel).toBeVisible();
 await panel.evaluate(async node=>{await Promise.all(Array.from(node.querySelectorAll('img'),image=>image.decode()));});
 return panel;
}
async function reloadUnchanged(page:Page){
 const before=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect(await raw(page)).toBe(before);await preserved(page);
}

test('revisiting Thud shows freedom and the harness fitted elsewhere, without changing any save',async({page},info)=>{
 test.setTimeout(180_000);let save=heartSave(8);save=expandedStep(save,travelProposal(restoreSave(save)!,7));await install(page,save);
 const before=await raw(page);const panel=await inspect(page,'Thud');
 await expect(panel).toContainText('He is free of restraints.');await expect(panel).toContainText('fitted to Working lift winch in The Old Lift');
 await expect(panel).not.toContainText('guards the hauling harness');await expect(panel).not.toContainText('with table');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await snapshot(page,'Thud',info.outputPath('thud-after-return.png'));
 expect(await raw(page)).toBe(before);await reloadUnchanged(page);await inspect(page,'Thud');
 await expect(inspection(page,'Thud')).toContainText('He is free of restraints.');
});

test('repairing and removing the forge patch updates inspection immediately and after reload',async({page},info)=>{
 test.setTimeout(240_000);await install(page,heartSave(9));
 for(const text of ['Take the tongs.','Cool the forge with the flask.','Repair the forge with the patch.']){await compose(page,text);await finishAction(page);}
 let panel=await inspect(page,'Working forge');
 await expect(panel).toContainText('repaired and cool enough');await expect(panel).toContainText('Fitted with Forge patch plate');await expect(panel).not.toContainText('Held open');
 await snapshot(page,'Working forge',info.outputPath('repaired-forge.png'));
 await compose(page,'Remove the patch for another use.');await finishAction(page);
 panel=await inspect(page,'Cracked forge');await expect(panel).toContainText('cracked, but its fittings are cool');
 await expect(panel).not.toContainText('Fitted with Forge patch plate');await reloadUnchanged(page);
 await expect(await inspect(page,'Cracked forge')).toContainText('cracked, but its fittings are cool');
});

test('a given seal stays yours after fitting and leaving it on the desk',async({page},info)=>{
 test.setTimeout(240_000);await install(page,heartSave(10));
 for(const text of ['Ask for the seal as a gift.','Fit the seal in the register.']){await compose(page,text);await finishAction(page);}
 await expect(await inspect(page,'Emergency register')).toContainText('seal is fitted');
 for(const text of ['Detach the seal.','Put the seal on the desk.']){await compose(page,text);await finishAction(page);}
 const panel=await inspect(page,'The Overseer');
 await expect(panel).toContainText('The control seal belongs to you.');await expect(panel).toContainText('lying in The Overseer’s Office');
 await expect(panel).not.toContainText('He owns the control seal');await expect(panel).not.toContainText('with table');
 await snapshot(page,'The Overseer',info.outputPath('overseer-after-gift.png'));
 await reloadUnchanged(page);await expect(await inspect(page,'Emergency register')).toContainText('no seal fitted');
});
