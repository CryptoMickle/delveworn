import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {restoreSave} from '../../app/living-dungeon/journey/engine';
import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {openingSavedGoal} from '../../app/living-dungeon/journey/opening-story';
import {OPENING_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {openPanel,closePanel} from './journey-navigation';

const otherKeys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY];
const originals=[
 {name:'malformed data',raw:'  {"note":"Milo’s map: æøå"}\r\nunfinished\t'},
 {name:'empty data',raw:''},
 {name:'a valid save from another version',raw:JSON.stringify({...newHeartSave(),runId:'recovery-original-v15'},null,2)+'\n'},
];
async function download(page:Page,label:string){
 const pending=page.waitForEvent('download');
 await page.getByRole('button',{name:label,exact:true}).click();
 const file=await pending;
 return {name:file.suggestedFilename(),bytes:await readFile((await file.path())!)};
}
for(const original of originals)test(`unreadable ${original.name} can be exported exactly and stays separate from the temporary visit`,async({page},info)=>{
 const requests:string[]=[];
 await page.route('**/api/living-dungeon/**',async route=>{requests.push(route.request().url());await route.abort();});
 await page.addInitScript(({key,raw,other})=>{
  if(localStorage.getItem(key)===null)localStorage.setItem(key,raw);
  for(const k of other)if(localStorage.getItem(k)===null)localStorage.setItem(k,'earlier journey stays untouched');
 },{key:OPENING_SAVE_KEY,raw:original.raw,other:otherKeys});
 await page.goto('/living-dungeon/opening');
 await expect(page.getByLabel('The room as it is now')).toBeVisible();
 await expect(page.getByRole('status').filter({hasText:'saved data could not be read'})).toBeVisible();
 const rawCopy=await download(page,'Download original saved data');
 expect(rawCopy.name).toBe('living-dungeon-original-saved-data.txt');
 expect(rawCopy.bytes).toEqual(Buffer.from(original.raw,'utf8'));
 await openPanel(page,'journal');
 await page.getByRole('textbox',{name:'Your goal',exact:true}).fill('Keep the original map safe.');
 await page.getByRole('button',{name:'Save goal · no turn',exact:true}).click();
 await closePanel(page);
 const visit=await download(page,'Download this visit'),save=JSON.parse(visit.bytes.toString('utf8')),world=restoreSave(save)!;
 expect(visit.name).toBe(`living-dungeon-${save.runId}.json`);
 expect(save.version).toBe(16);expect(world).not.toBeNull();expect(world.turn).toBe(0);
 expect(openingSavedGoal(world)).toBe('Keep the original map safe.');
 expect(await page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY)).toBe(original.raw);
 expect((await download(page,'Download original saved data')).bytes).toEqual(rawCopy.bytes);
 await page.screenshot({path:info.outputPath('separate-original-and-visit-exports.png')});
 await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();
 expect((await download(page,'Download original saved data')).bytes).toEqual(rawCopy.bytes);
 expect(await page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY)).toBe(original.raw);
 expect(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),otherKeys)).toEqual(otherKeys.map(()=>'earlier journey stays untouched'));
 expect(requests).toHaveLength(0);
});
