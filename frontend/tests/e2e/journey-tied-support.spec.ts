import {test,expect,type Page} from '@playwright/test';
import {restoreSave,SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {worksPowered} from '../../app/living-dungeon/journey/deep-rules';
import {openGateSave,worksLineSave,tie,untie} from '../fixtures/tied-support';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction} from './journey-navigation';
const keys=[SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY];
async function install(page:Page,save:Save,key:string,path:string,actions:Record<string,Proposal>){
 await page.addInitScript(({key,save,keys})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  for(const k of keys)if(k!==key&&!localStorage.getItem(k))localStorage.setItem(k,`untouched-${k}`);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{key,save,keys});
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON(),w=restoreSave(b.save)!,proposal=actions[b.text];
  expect(proposal,`Unexpected request: ${b.text}`).toBeDefined();
  return route.fulfill({json:{source:'ai',proposal,revision:w.turn,runId:w.runId,requestId:b.requestId}});
 });
 await page.goto(path);await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function act(page:Page,text:string){await compose(page,text);await finishAction(page);}
async function world(page:Page,key:string){return restoreSave(JSON.parse(await page.evaluate(key=>localStorage.getItem(key)!,key)))!;}
async function preserved(page:Page,key:string){
 const before=await page.evaluate(key=>localStorage.getItem(key),key);await page.reload();
 await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(before);
 for(const k of keys.filter(k=>k!==key))expect(await page.evaluate(k=>localStorage.getItem(k),k)).toBe(`untouched-${k}`);
}
async function snapshot(page:Page,path:string){
 await page.getByRole('group',{name:/^Room floor/}).evaluate(async room=>{
  const bg=getComputedStyle(room).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const sources=[bg,...Array.from(room.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal),...Array.from(document.images,i=>i.currentSrc||i.src)].filter((s):s is string=>!!s);
  await Promise.all([...new Set(sources)].map(async src=>{const i=new Image();i.src=src;await i.decode();}));
 });
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path});
}
test('a tied gate shows its real cord; untying shuts the gate and frees the same cord for a bell',async({page},info)=>{
 test.setTimeout(180_000);
 const tieText='Tie the open gate back with my rope. Save the wood for later.',undo='Untie the rope from the gate and connect it to the bell. Do not ring it.';
 await install(page,openGateSave(),SAVE_KEY,'/living-dungeon/archive/original',{[tieText]:tie('door'),[undo]:p([...untie().effects,e({kind:'connect',target:'bell',materials:['rope']})])});
 await act(page,tieText);
 await expect(page.locator('[data-link-material="rope"][data-link-target="door"]')).toHaveAttribute('d',/^M/);
 await expect(page.getByText('TIED OPEN',{exact:true})).toBeVisible();
 await snapshot(page,info.outputPath('gate-tied.png'));
 await preserved(page,SAVE_KEY);await act(page,undo);
 await expect(page.locator('[data-link-material="rope"][data-link-target="door"]')).toHaveCount(0);
 await expect(page.locator('[data-link-material="rope"][data-link-target="bell"]')).toBeVisible();
 expect((await world(page,SAVE_KEY)).things.find(t=>t.id==='door')!.tags).not.toContain('open');
 expect((await world(page,SAVE_KEY)).things.filter(t=>t.id==='rope')).toHaveLength(1);await preserved(page,SAVE_KEY);
});
test('a tied sluice visibly drains the works and loses water power when the player takes the line back',async({page},info)=>{
 test.setTimeout(180_000);
 const tieText='Lash the turned sluice wheel in place with the spare cord. Keep the wooden spar loose.',undo='Untie the spare cord and carry it with me.';
 await install(page,worksLineSave(),DEEPER_SAVE_KEY,'/living-dungeon/deeper',{[tieText]:tie('works-sluice','spare-cord'),[undo]:untie('spare-cord')});
 await act(page,tieText);
 await expect(page.locator('[data-link-material="spare-cord"][data-link-target="works-sluice"]')).toHaveAttribute('d',/^M/);
 await expect(page.getByText('Water power reaches the Old Lift',{exact:false})).toBeVisible();
 await snapshot(page,info.outputPath('sluice-tied-room.png'));
 const button=page.getByRole('button',{name:'Inspect Coil of spare cord',exact:true});await expect(button).toBeVisible();
 await button.click();await expect(page.getByRole('heading',{name:'Coil of spare cord',exact:true})).toBeVisible();
 await snapshot(page,info.outputPath('sluice-tied.png'));await preserved(page,DEEPER_SAVE_KEY);
 await act(page,undo);await expect(page.locator('[data-link-material="spare-cord"]')).toHaveCount(0);
 const w=await world(page,DEEPER_SAVE_KEY);expect(worksPowered(w)).toBe(false);expect(w.things.find(t=>t.id==='spare-cord')!.place).toBe('player');
 expect(w.things.find(t=>t.id==='works-spar')!.place).toBe('table');await preserved(page,DEEPER_SAVE_KEY);
 await snapshot(page,info.outputPath('sluice-released.png'));
});
