import {test,expect,type Page} from '@playwright/test';
import {HEART_SAVE_KEY,DEEPER_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {readyForgeSave,forgeGuard,forgePry} from '../fixtures/forged-equipment';
import {effect as e,proposal as p,open} from '../fixtures/journey';
import {compose,finishAction,openPanel,closePanel,travelTo} from './journey-navigation';

const protectedSlots=Object.fromEntries([DEEPER_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY].map(key=>[key,`forging-preserve-${key}`]));
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function photograph(page:Page,path:string){
 await page.getByRole('group',{name:/^Room floor/}).evaluate(async room=>{
  const background=getComputedStyle(room).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const sources=[background,...Array.from(room.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal),...Array.from(document.images,i=>i.currentSrc||i.src)].filter((s):s is string=>!!s);
  await Promise.all([...new Set(sources)].map(async src=>{const i=new Image();i.src=src;await i.decode();}));
 });
 await page.screenshot({path});
}
for(const guard of [true,false])test(`player-designed ${guard?'Ember mitt':'Crooked crow'} stays visible and works in the Heart after reload`,async({page},info)=>{
 test.setTimeout(240_000);const save=readyForgeSave(),plan=guard?forgeGuard():forgePry(),name=plan.effects[0].name;
 plan.effects.push(e({kind:'place',target:'$craft:1',name:'near',materials:['foundry-forge']}));
 await page.addInitScript(({key,value,protectedSlots})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,value);
  for(const [key,value]of Object.entries(protectedSlots))if(!localStorage.getItem(key))localStorage.setItem(key,value);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{key:HEART_SAVE_KEY,value:JSON.stringify(save),protectedSlots});
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON(),w=restoreSave(b.save)!;let action:Proposal;
  if(b.text===`Make ${name} and set it beside the forge.`)action=plan;
  else if(b.text===`Pick up ${name}.`)action=p([e({kind:'move',target:w.things.find(t=>t.name===name)!.id,place:'player'})]);
  else if(b.text==='Open the passage.')action=open('foundry-exit');
  else if(b.text==='Stop the machinery with my invention.')action=p([e({kind:'tag',target:'heart-governor',tag:guard?'open':'broken',enabled:!guard})],{risk:guard?'safe':'bold'});
  else throw new Error(`Unexpected request: ${b.text}`);
  return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});
 });
 await page.goto('/living-dungeon/heart');await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await compose(page,`Make ${name} and set it beside the forge.`);await finishAction(page);await closePanel(page);
 const made=(await world(page)).things.find(t=>t.name===name)!;expect(made.position).toBeTruthy();
 await expect(page.getByRole('button',{name:`Inspect ${name}`,exact:true})).toBeVisible();
 // The inventory's inspect route also works if the player overlaps the new object.
 await openPanel(page,'things');await page.getByRole('button',{name:new RegExp(`^${name}`)}).click();
 await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
 await expect(page.getByText(guard?/^Protects your hands at hot controls while carried\./:/^Can break heavy machinery in a bold attempt while carried\./).last()).toBeVisible();
 await photograph(page,info.outputPath('custom-equipment-inspected.png'));await closePanel(page);
 const stored=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await raw(page)).toBe(stored);
 for(const text of [`Pick up ${name}.`,'Open the passage.']){await compose(page,text);await finishAction(page);}
 await travelTo(page,'Explore The Dungeon Heart');await finishAction(page);
 await compose(page,'Stop the machinery with my invention.');await finishAction(page);await closePanel(page);
 const w=await world(page);expect(w.things.find(t=>t.id==='heart-governor')!.tags).not.toContain('open');
 expect(w.living!.functions[made.id]).toEqual([guard?'heat-guard':'heavy-pry']);
 expect(w.things.find(t=>t.id==='foundry-tongs')!.place).toBe('player');
 expect(w.things.filter(t=>t.name===name)).toHaveLength(1);expect(w.things.some(t=>t.id==='foundry-metal')).toBe(false);
 await expect(page.getByText('Escape routes: closed · Machinery: stopped')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await photograph(page,info.outputPath('custom-equipment-heart-outcome.png'));
 for(const [key,value]of Object.entries(protectedSlots))expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(value);
});
