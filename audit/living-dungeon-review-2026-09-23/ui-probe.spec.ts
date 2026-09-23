// Audit-only reproduction. Passing assertions below confirm bugs, not fixes.
import {test,expect} from '../../frontend/node_modules/@playwright/test';
import {SAVE_KEY,GUIDE_SAVE_KEY,restoreSave} from '../../frontend/app/living-dungeon/journey/engine';
import {openPanel,closePanel,finishAction} from '../../frontend/tests/e2e/journey-navigation';

for (const [width,height] of [[390,844],[844,390]]) test(`loaded room and orientation audit ${width}`,async({page},info)=>{
  await page.setViewportSize({width,height});
  await page.goto('/living-dungeon/learn',{waitUntil:'networkidle'});
  await page.evaluate(async()=>{await document.fonts.ready;});
  await expect.poll(()=>page.evaluate(()=>[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0;}).every(i=>i.complete&&i.naturalWidth>0))).toBe(true);
  const metrics=await page.evaluate(()=>({width:innerWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,failedImages:[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&!i.naturalWidth;}).map(i=>i.alt)}));
  await info.attach('viewport-metrics',{body:JSON.stringify(metrics,null,2),contentType:'application/json'});
  await page.screenshot({path:info.outputPath(`loaded-${width}.png`),fullPage:false});
  expect(metrics.failedImages).toEqual([]);
  if(width===844){expect(await page.getByRole('navigation',{name:'Room actions'}).count()).toBe(0);expect(metrics.scrollHeight).toBeGreaterThan(height*3);}
  else await expect(page.getByRole('navigation',{name:'Room actions'})).toBeVisible();
});

test('audit reproduction: editing memory discards unsent action draft',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(key=>localStorage.setItem(key,'production-sentinel'),SAVE_KEY);
  await page.goto('/living-dungeon/learn',{waitUntil:'networkidle'});
  await openPanel(page,'rook');
  await page.getByLabel('Describe your action and what you hope it will do.').fill('Use the rope and bell to draw Gary away from Milo.');
  await closePanel(page);await openPanel(page,'journal');
  await page.getByLabel('A preference or correction').fill('Keep Milo safe.');
  await page.getByRole('button',{name:'Remember this · no turn',exact:true}).click();
  await finishAction(page);await openPanel(page,'rook');
  await expect(page.getByLabel('Describe your action and what you hope it will do.')).toHaveValue('');
  const saved=await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  expect(restoreSave(JSON.parse(saved!))!.turn).toBe(0);
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe('production-sentinel');
  await page.screenshot({path:info.outputPath('draft-lost-after-memory.png')});
});
