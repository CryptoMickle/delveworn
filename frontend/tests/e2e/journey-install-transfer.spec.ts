import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { newLivingSave } from '../../app/living-dungeon/journey/engine';
import { newHeartSave } from '../../app/living-dungeon/journey/side-trip';
import { HEART_SAVE_KEY, GUIDE_SAVE_KEY, SAVE_KEY } from '../../app/living-dungeon/journey/save-keys';
import { JOURNEY_TRANSFER_FORMAT } from '../../app/living-dungeon/journey/journey-transfer';
const heartRaw = JSON.stringify(newHeartSave(),null,2), guideRaw = JSON.stringify(newLivingSave());
const bundle = JSON.stringify({format:JOURNEY_TRANSFER_FORMAT,version:1,entries:[{key:HEART_SAVE_KEY,raw:heartRaw},{key:GUIDE_SAVE_KEY,raw:guideRaw}]});
async function start(page:Page, entries:[string,string][]=[], standalone=false){
  await page.addInitScript(({entries,standalone})=>{
    if(!sessionStorage.getItem('install-test-seeded')){sessionStorage.setItem('install-test-seeded','yes');for(const [key,value] of entries)localStorage.setItem(key,value);}
    if(standalone)Object.defineProperty(navigator,'standalone',{configurable:true,value:true});
  },{entries,standalone});
  await page.route('**/api/living-dungeon/**',route=>route.abort('blockedbyclient'));
  await page.goto('/living-dungeon/install');
  await expect(page.getByRole('heading',{name:standalone?'Back in the dungeon.':'Play without Safari’s address bar.'})).toBeVisible();
}
const choose = (page:Page,raw=bundle)=>page.getByLabel('Choose journey backup',{exact:true}).setInputFiles({name:'living-dungeon-journeys.json',mimeType:'application/json',buffer:Buffer.from(raw)});
const browserSaves=(page:Page)=>page.evaluate(({heart,guide,original})=>({heart:localStorage.getItem(heart),guide:localStorage.getItem(guide),original:localStorage.getItem(original),account:localStorage.getItem('private-account')}),{heart:HEART_SAVE_KEY,guide:GUIDE_SAVE_KEY,original:SAVE_KEY});
test('installation describes separate storage and backs up exact raw journeys without account data',async({page},info)=>{
  await start(page,[[HEART_SAVE_KEY,heartRaw],[SAVE_KEY,'unreadable-original'],['private-account','private-do-not-export']]);
  await expect(page.getByRole('heading',{name:'Set up Home Screen play'})).toBeVisible();
  await expect(page.getByRole('main')).toContainText('Safari and the Home Screen app keep separate progress.');
  const before=await browserSaves(page);
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Download journey backup',exact:true}).click();
  const file=await download,path=await file.path();expect(path).not.toBeNull();
  const exported=JSON.parse(await readFile(path!,'utf8'));
  expect(exported.entries).toEqual([{key:SAVE_KEY,raw:'unreadable-original'},{key:HEART_SAVE_KEY,raw:heartRaw}]);
  expect(JSON.stringify(exported)).not.toContain('private-do-not-export');expect(await browserSaves(page)).toEqual(before);
  await page.screenshot({path:info.outputPath('safari-install-backup.png'),fullPage:true});
});
test('choosing a file previews it without writing; explicit restore adds exact copies and preserves existing saves',async({page},info)=>{
  await start(page,[[SAVE_KEY,'protected-original'],['private-account','protected-account']],true);
  await expect(page.getByRole('heading',{name:'Set up Home Screen play'})).toHaveCount(0);
  const before=await browserSaves(page);await choose(page);
  const preview=page.getByLabel('Backup preview');await expect(preview).toContainText('2 new copies will be added.');
  expect(await browserSaves(page)).toEqual(before);
  await preview.getByRole('button',{name:'Restore backup',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('2 saved journeys were copied here.');
  expect(await browserSaves(page)).toEqual({...before,heart:heartRaw,guide:guideRaw});
  await expect(page.getByRole('link',{name:'Open Heart journey',exact:true})).toHaveAttribute('href','/living-dungeon/heart?view=room');
  await expect(preview.getByRole('button',{name:'Restore backup',exact:true})).toBeDisabled();
  await page.setViewportSize({width:844,height:390});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('installed-restored-landscape.png'),fullPage:true});
  await page.reload();expect(await browserSaves(page)).toEqual({...before,heart:heartRaw,guide:guideRaw});
});
test('a single different journey blocks the entire backup and cannot replace a production save',async({page},info)=>{
  await start(page,[[HEART_SAVE_KEY,JSON.stringify(newHeartSave())],[SAVE_KEY,'protected-original']],true);
  const before=await browserSaves(page);await choose(page);
  const preview=page.getByLabel('Backup preview');await expect(preview).toContainText('Nothing will be restored or replaced.');
  await expect(preview.getByRole('button',{name:'Restore backup',exact:true})).toBeDisabled();expect(await browserSaves(page)).toEqual(before);
  await page.screenshot({path:info.outputPath('restore-conflict-preserved.png'),fullPage:true});
});
test('an unreadable or wrong-format backup never produces a restore action',async({page})=>{
  await start(page,[[SAVE_KEY,'protected-original']],true);const before=await browserSaves(page);
  await choose(page,JSON.stringify({format:JOURNEY_TRANSFER_FORMAT,version:1,entries:[{key:GUIDE_SAVE_KEY,raw:'broken'}]}));
  await expect(page.getByRole('main').getByRole('alert')).toContainText('cannot be read');await expect(page.getByRole('button',{name:'Restore backup',exact:true})).toHaveCount(0);
  await choose(page,JSON.stringify({version:2,entries:[]}));await expect(page.getByRole('main').getByRole('alert')).toContainText('not a supported Living Dungeon backup');expect(await browserSaves(page)).toEqual(before);
});

test('installed Continue requests room view once without rewriting the saved page-view preference',async({page})=>{
  await start(page,[[HEART_SAVE_KEY,heartRaw],['delveworn-room-view-v1','page']],true);
  const before=await browserSaves(page);
  const next=page.getByRole('link',{name:'Open Heart journey',exact:true});
  await expect(next).toHaveAttribute('href','/living-dungeon/heart?view=room');await next.click();
  await expect(page.locator('[data-room-mode="immersive"]')).toBeVisible();
  await expect(page).toHaveURL(/\/living-dungeon\/heart$/);
  expect(await page.evaluate(()=>localStorage.getItem('delveworn-room-view-v1'))).toBe('page');
  expect(await browserSaves(page)).toEqual(before);
});
test('Safari Continue respects page view and a saved practice is offered even when unreadable',async({page})=>{
  await start(page,[[GUIDE_SAVE_KEY,'unreadable-original'],['delveworn-room-view-v1','page']]);
  const next=page.getByRole('link',{name:'Open practice from the beginning',exact:true});
  await expect(next).toHaveAttribute('href','/living-dungeon/learn');
  await expect(page.getByRole('link',{name:'Start your journey',exact:true})).toHaveCount(0);
  await next.click();await expect(page.getByText('This room is running for this visit only:',{exact:false})).toBeVisible();
  await expect(page.locator('[data-room-mode="immersive"]')).toHaveCount(0);
  expect((await browserSaves(page)).guide).toBe('unreadable-original');
  expect(await page.evaluate(()=>localStorage.getItem('delveworn-room-view-v1'))).toBe('page');
});

for(const preference of [null,'page'] as const)test(`standalone without a room query ${preference === null ? 'defaults to immersive play' : 'respects an existing page preference'}`,async({page})=>{
  await start(page,[[HEART_SAVE_KEY,heartRaw],...(preference === null ? [] : [['delveworn-room-view-v1',preference] as [string,string]])],true);
  await page.goto('/living-dungeon/heart');await expect(page.locator('#journey-room')).toBeVisible();
  if(preference === null)await expect(page.locator('[data-room-mode="immersive"]')).toBeVisible();
  else await expect(page.locator('[data-room-mode="immersive"]')).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('delveworn-room-view-v1'))).toBe(preference);
  expect((await browserSaves(page)).heart).toBe(heartRaw);
});
