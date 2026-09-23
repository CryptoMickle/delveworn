import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {GUIDE_SAVE_KEY,SAVE_KEY,newLivingSave,restoreSave} from '../../app/living-dungeon/journey/engine';
import {compactSave} from '../../app/living-dungeon/journey/save-archive';
import {effect,proposal} from '../fixtures/journey';
import {openPanel,closePanel,compose,finishAction} from './journey-navigation';
const words=(page:Page)=>page.getByLabel('Describe your action and what you hope it will do.');
const world=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY))!))!;

test('remember, correct and forget preserve the unsent idea, selected figure and journal panel',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(k=>localStorage.setItem(k,'preserved-main'),SAVE_KEY);
  await page.goto('/living-dungeon/learn');
  await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
  await openPanel(page,'rook');const draft='Use the rope to ring the bell from behind Gary.';await words(page).fill(draft);
  await openPanel(page,'journal');await page.getByLabel('A preference or correction').fill('Protect Milo.');
  await page.getByRole('button',{name:'Remember this · no turn',exact:true}).click();
  await expect(page.getByRole('button',{name:'Forget this note',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Correct this note',exact:true}).click();
  await page.getByLabel('A preference or correction').fill('Protect Milo and avoid fire.');
  await page.getByRole('button',{name:'Save correction · no turn',exact:true}).click();
  expect((await world(page)).living!.notes[0].text).toBe('Protect Milo and avoid fire.');
  await page.getByRole('button',{name:'Forget this note',exact:true}).click();
  await expect(page.getByRole('button',{name:'Forget this note',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Close panel',exact:true})).toBeVisible();
  await openPanel(page,'rook');await expect(words(page)).toHaveValue(draft);
  await expect(page.getByText('About Gary',{exact:false})).toBeVisible();
  expect((await world(page)).turn).toBe(0);expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('preserved-main');
  await page.screenshot({path:info.outputPath('preserved-draft.png')});
});

test('a pending interpretation prevents preference mutation without discarding either request or draft',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/living-dungeon/learn');
  await openPanel(page,'journal');await page.getByLabel('A preference or correction').fill('Protect Milo.');await page.getByRole('button',{name:'Remember this · no turn',exact:true}).click();
  let release!:()=>void;
  await page.route('**/api/living-dungeon/journey',async route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await new Promise<void>(r=>release=r);await route.fulfill({json:{source:'ai',proposal:proposal([effect({kind:'reflect',text:'Milo needs the key.'})]),runId:w.runId,revision:w.turn,requestId:b.requestId}});});
  await compose(page,'What does Milo need?');await expect.poll(()=>!!release).toBe(true);
  await openPanel(page,'journal');await expect(page.getByRole('button',{name:'Forget this note',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'Correct this note',exact:true})).toBeDisabled();
  release();await finishAction(page);expect((await world(page)).living!.notes[0].text).toBe('Protect Milo.');expect((await world(page)).turn).toBe(0);
});

test('journal overflow preserves the last valid save and offers a downloadable copy',async({page},info)=>{
  test.setTimeout(90000);
  let save=newLivingSave();save.entries=Array.from({length:10000},()=>({proposal:proposal([effect({kind:'reflect',text:'I am here.'})]),roll:0}));save=compactSave(save);
  await page.addInitScript(({key,main,save})=>{localStorage.setItem(key,save);localStorage.setItem(main,'preserved-main');},{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save:JSON.stringify(save)});
  await page.goto('/living-dungeon/learn');await openPanel(page,'journal');
  await page.getByLabel('A preference or correction').fill('Protect Milo.');await page.getByRole('button',{name:'Remember this · no turn',exact:true}).click();
  await closePanel(page);await expect(page.getByText(/journal is full/)).toBeVisible();await expect(page.getByText('Opening your expedition…')).toHaveCount(0);
  expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(JSON.stringify(save));
  const downloading=page.waitForEvent('download');await page.getByRole('button',{name:'Download journey',exact:true}).click();const download=await downloading;
  const exported=JSON.parse(await readFile((await download.path())!,'utf8'));expect(exported).toEqual(save);expect(restoreSave(exported)).not.toBeNull();
  await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('preserved-main');
  await page.screenshot({path:info.outputPath('valid-room-after-boundary.png')});
});
