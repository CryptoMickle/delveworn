import {test,expect,type Page} from '@playwright/test';
import {restoreSave,HEART_SAVE_KEY,DEEPER_SAVE_KEY,GUIDE_SAVE_KEY,SAVE_KEY,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {companyProposal} from '../../app/living-dungeon/journey/milo-company';
import {expandedStep} from '../fixtures/expanded-journey';
import {heartEscapeSave} from '../fixtures/heart-escape';
import {heartSave} from '../fixtures/heart-journey';
import {proposal as p,effect as e} from '../fixtures/journey';
import {finishAction} from './journey-navigation';

const protectedSlots=Object.fromEntries([SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY,DEEPER_SAVE_KEY].map(key=>[key,`clarity-preserve-${key}`]));
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const exit=(page:Page)=>page.getByRole('region',{name:'Emergency exit',exact:true});
async function install(page:Page,save:Save){
 await page.addInitScript(({key,value,protectedSlots})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,value);
  for(const [slot,value]of Object.entries(protectedSlots))if(!localStorage.getItem(slot))localStorage.setItem(slot,value);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{key:HEART_SAVE_KEY,value:JSON.stringify(save),protectedSlots});
 await page.route('**/api/living-dungeon/journey',route=>route.fulfill({status:503,json:{error:'This control test does not call AI.'}}));
 await page.goto('/living-dungeon/heart');await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function preserved(page:Page){for(const [key,value]of Object.entries(protectedSlots))expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(value);}

test('the room emergency route shows its promise consequence and one click finishes without altering old slots',async({page},info)=>{
 test.setTimeout(240_000);await install(page,heartEscapeSave(true));
 const before=await raw(page),turn=(await world(page)).turn,origin=JSON.stringify(JSON.parse(before!).origin);
 await expect(exit(page)).toContainText('Opened from the Heart. Leaving finishes this journey.');
 await expect(exit(page)).toContainText('Return Kevin’s spare hammer intact to Quartermaster Kevin before escaping.');
 const leave=exit(page).getByRole('button',{name:'Leave via emergency route',exact:true});
 await expect(leave).toBeEnabled();await expect(leave).toHaveAccessibleDescription(/Return Kevin’s spare hammer/);
 expect((await world(page)).things.find(t=>t.id==='foundry-exit')!.tags).not.toContain('open');
 expect(await raw(page)).toBe(before);await exit(page).screenshot({path:info.outputPath('emergency-promise.png')});
 await leave.click();await finishAction(page);
 const after=await world(page);expect(after.won).toBe(true);expect(after.turn).toBe(turn+1);expect(after.living!.debts.find(d=>d.item==='hammer')!.status).toBe('broken');
 expect(JSON.stringify(JSON.parse((await raw(page))!).origin)).toBe(origin);await expect(exit(page)).toHaveCount(0);
 const saved=await raw(page);await page.reload();expect(await raw(page)).toBe(saved);await preserved(page);
});

test('the room emergency route waits for Milo and cannot start during paused playback',async({page})=>{
 test.setTimeout(240_000);const save=expandedStep(heartEscapeSave(),companyProposal('stay'));await install(page,save);
 const leave=exit(page).getByRole('button',{name:'Leave via emergency route',exact:true});
 await expect(leave).toBeDisabled();await expect(exit(page)).toContainText('Milo is waiting here. Ask him to follow');
 const before=await raw(page);await page.getByRole('button',{name:'Milo, follow me',exact:true}).click();
 await expect(page.getByLabel('Room playback')).toBeVisible();
 await expect(leave).toBeDisabled();const pause=page.getByLabel('Room playback').getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.click();
 await expect(leave).toBeDisabled();const afterFollow=await raw(page);expect(afterFollow).not.toBe(before);
 await finishAction(page);await expect(leave).toBeEnabled();expect(await raw(page)).toBe(afterFollow);
 await leave.click();await finishAction(page);expect((await world(page)).won).toBe(true);await preserved(page);
});

test('closing the actual manifold removes the room shortcut after returning and reloading',async({page})=>{
 test.setTimeout(240_000);let save=heartEscapeSave();
 for(const room of [8,10,11])save=expandedStep(save,travelProposal(restoreSave(save)!,room));
 save=expandedStep(save,p([e({kind:'tag',target:'heart-manifold',tag:'open',enabled:false})]));
 save=expandedStep(save,travelProposal(restoreSave(save)!,9));await install(page,save);
 await expect(exit(page)).toHaveCount(0);expect((await world(page)).things.find(t=>t.id==='heart-manifold')!.tags).not.toContain('open');
 await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();await expect(exit(page)).toHaveCount(0);await preserved(page);
});

test('emergency consequences fit narrow and landscape screens with larger text',async({page},info)=>{
 test.setTimeout(240_000);await install(page,heartEscapeSave(true));const before=await raw(page);
 for(const size of [{width:320,height:700},{width:390,height:844},{width:844,height:390},{width:932,height:430}]){
  await page.setViewportSize(size);await expect(exit(page)).toBeVisible();await expect(exit(page).getByRole('button')).toBeEnabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(await exit(page).evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await exit(page).screenshot({path:info.outputPath(`emergency-${size.width}x${size.height}.png`)});
 }
 await page.setViewportSize({width:320,height:700});await page.addStyleTag({content:'html{font-size:200%!important}'});
 expect(await exit(page).evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await expect(exit(page).getByRole('button')).toHaveAccessibleDescription(/Return Kevin’s spare hammer/);
 const promise=exit(page).getByRole('listitem');await promise.scrollIntoViewIfNeeded();await expect(promise).toBeInViewport({ratio:1});
 expect(await promise.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&(el===hit||el.contains(hit));})).toBe(true);
 await page.screenshot({path:info.outputPath('emergency-larger-text.png')});expect(await raw(page)).toBe(before);await preserved(page);
});

test('Foundry patch, blank and tongs have distinct visible material illustrations',async({page},info)=>{
 test.setTimeout(180_000);await install(page,heartSave(9));
 // Public assets can arrive after the controls. Capture the actual room once
 // its background and SVG-backed characters have decoded, not a loading frame.
 await page.getByRole('group',{name:/^Room floor/}).evaluate(async floor=>{
  const background=getComputedStyle(floor).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const sources=[background,...Array.from(floor.querySelectorAll<SVGImageElement>('image'),image=>image.href.baseVal)].filter((src):src is string=>!!src);
  await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
  await Promise.all(Array.from(floor.querySelectorAll('img'),image=>image.decode()));
 });
 for(const [name,id]of [['Forge patch plate','foundry-patch'],['Spare iron blank','foundry-metal']]){
  const item=page.getByRole('button',{name:`Inspect ${name}`,exact:true});await expect(item).toBeVisible();
  await expect(item.locator(`svg[data-prop-shape="${id}"]`)).toBeVisible();
 }
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('foundry-materials.png')});
 await page.getByText('Materials · 2',{exact:true}).click();
 const tongs=page.getByRole('group',{name:'More materials in this room'}).getByRole('button',{name:/Forge tongs/});
 await expect(tongs.locator('svg[data-prop-shape="foundry-tongs"]')).toBeVisible();
 await tongs.screenshot({path:info.outputPath('forge-tongs.png')});await preserved(page);
});
