import {test,expect} from '@playwright/test';
import {continueDeeperSave,restoreSave,travelProposal} from '../../app/living-dungeon/journey/engine';
import {DEEPER_SAVE_KEY,EXPEDITION_SAVE_KEY,SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {expandedSave,expandedStep} from '../fixtures/expanded-journey';
import {endingSaveKey} from '../../app/living-dungeon/journey/return-journey';
import {finishAction,closePanel,openPanel} from './journey-navigation';

test('the longer-journey entry reopens a completed Echo ending without resetting it',async({page},info)=>{
  test.setTimeout(180_000);
  const earlier=expandedSave('won',false),copy=continueDeeperSave(earlier);
  const finished=expandedStep(copy,travelProposal(restoreSave(copy)!,4)),raw=JSON.stringify(finished),before=restoreSave(finished)!;
  const protectedSlots=[SAVE_KEY,EXPEDITION_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,SIDE_SAVE_KEY];
  await page.addInitScript(({key,raw,slots})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    for(const slot of slots)if(!localStorage.getItem(slot))localStorage.setItem(slot,`preserved:${slot}`);
  },{key:DEEPER_SAVE_KEY,raw,slots:protectedSlots});
  let requests=0;await page.route('**/api/living-dungeon/**',route=>{requests++;return route.abort();});
  await page.goto('/living-dungeon/journeys');
  await page.getByText('Earlier saved games',{exact:true}).click();
  await page.getByRole('link',{name:'Open saved below echo',exact:true}).click();
  const card=page.getByRole('region',{name:'Keep exploring after your ending'});
  await expect(card.getByRole('heading',{name:'There is more below Echo.'})).toBeVisible();
  expect(await page.evaluate(key=>localStorage.getItem(key),DEEPER_SAVE_KEY)).toBe(raw);
  await card.screenshot({path:info.outputPath('completed-journey-choice.png')});
  await card.getByRole('button',{name:'Return to Echo’s Threshold',exact:true}).click();
  const travel=page.getByRole('region',{name:'Travel between rooms'});
  await expect(travel.getByRole('button',{name:'Explore The Flooded Works',exact:true})).toBeVisible();
  const read=async()=>JSON.parse((await page.evaluate(key=>localStorage.getItem(key),DEEPER_SAVE_KEY))!);
  const returned=restoreSave(await read())!;
  expect(returned.won).toBe(false);expect({...returned,won:before.won,memories:before.memories}).toEqual(before);
  expect(await page.evaluate(key=>localStorage.getItem(key),endingSaveKey(DEEPER_SAVE_KEY,finished))).toBe(raw);
  await travel.getByRole('button',{name:'Explore The Flooded Works',exact:true}).click();
  await finishAction(page);await closePanel(page);
  const continued=await read();expect(restoreSave(continued)?.room).toBe(6);
  expect(restoreSave(continued)?.turn).toBe(before.turn+1);
  await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await read()).toEqual(continued);
  await page.getByRole('group',{name:/^Room floor/}).evaluate(async floor=>{
    const sources=Array.from(floor.querySelectorAll<SVGImageElement>('image'),image=>image.href.baseVal);
    const background=getComputedStyle(floor).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    if(background)sources.push(background);
    await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
    await Promise.all(Array.from(floor.querySelectorAll('img'),image=>image.decode()));
  });
  await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('continued-below-echo.png')});
  await openPanel(page,'journal');
  await expect(page.getByRole('region',{name:'Your journey record'})).toContainText('returned from the surface');
  for(const key of protectedSlots)expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(`preserved:${key}`);
  expect(requests).toBe(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
