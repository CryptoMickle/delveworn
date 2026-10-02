import {test,expect} from '@playwright/test';
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {expandedSave,expandedStep} from '../fixtures/expanded-journey';
import {chosenRepairSave,fitRepair} from '../fixtures/chosen-repair';
import {effect as e,proposal as p} from '../fixtures/journey';
import {closePanel,openPanel} from './journey-navigation';

for(const scene of ['broken','repaired','alcove','witness'] as const)test(`painted props in ${scene} retain state and inspection`,async({page},info)=>{
  test.setTimeout(120_000);
  let save=scene==='broken'||scene==='repaired'?chosenRepairSave():expandedSave(scene==='alcove'?'alcove':'archive');
  if(scene==='repaired')save=expandedStep(save,fitRepair('stores-door','stores-boards','hammer'));
  if(scene==='witness')save=expandedStep(save,p([e({kind:'tag',target:'witness',tag:'bound',enabled:true})],{risk:'uncertain'}));
  await page.addInitScript(({key,raw,main})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);localStorage.setItem(main,'production-kept');},{key:scene==='alcove'||scene==='witness'?EXPEDITION_SAVE_KEY:GUIDE_SAVE_KEY,raw:JSON.stringify(save),main:SAVE_KEY});
  await page.goto(scene==='alcove'||scene==='witness'?'/living-dungeon/adventure':'/living-dungeon/learn');
  const room=page.getByRole('group',{name:/^Room floor/});await expect(room).toBeVisible();
  if(scene==='broken'||scene==='repaired'){
    await expect(room.locator('[data-ramp-art]')).toHaveAttribute('data-ramp-art',scene);
    await expect(room.locator('[data-scene-target="stores-door"] [data-condition-art]')).not.toHaveAttribute('data-condition-art',/broken/);
    await room.getByRole('button',{name:'Examine loading ramp'}).click();
    await expect(page.getByRole('heading',{name:restoreSave(save)!.things.find(t=>t.id==='stores-door')!.name,exact:true})).toBeVisible();
    await expect(page.getByText(scene==='broken'?/loading ramp beyond the gate has collapsed/:/loading ramp is repaired/).first()).toBeVisible();
    await closePanel(page);
  }else if(scene==='alcove'){
    await expect(room.locator('image[href$="cord-coil-v1.webp"]')).toHaveCount(1);
    await expect(room.locator('image[href$="folded-fabric-v1.webp"]')).toHaveCount(1);
    await openPanel(page,'things');await page.getByRole('button',{name:/^Coil of spare cord/}).first().click();await closePanel(page);
  }else await expect(room.locator('[data-scene-target="witness"] image[href$="rope-restraint-v1.webp"]')).toHaveCount(1);
  await room.evaluate(async node=>{
    const bg=getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const urls=[bg,...Array.from(node.querySelectorAll<SVGImageElement>('image'),i=>i.href.baseVal)].filter((s):s is string=>!!s);
    await Promise.all([...new Set(urls)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
  });
  await room.screenshot({path:info.outputPath(`${scene}-room.png`)});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('production-kept');
});
