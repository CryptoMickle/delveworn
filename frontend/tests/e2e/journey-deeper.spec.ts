import {test,expect,type Page} from '@playwright/test';
import {DEEPER_SAVE_KEY,SAVE_KEY,restoreSave,continueDeeperSave,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {expandedSave,expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p,open} from '../fixtures/journey';
import {compose,finishAction,travelTo,openPanel,onPhone} from './journey-navigation';

const raw=(page:Page,key=DEEPER_SAVE_KEY)=>page.evaluate(slot=>localStorage.getItem(slot),key);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;

test('a completed Echo expedition can be copied without altering its original ending',async({page})=>{
  test.setTimeout(120_000);
  const original=expandedSave('won',false),originalRaw=JSON.stringify(original);
  await page.addInitScript(({key,source,main})=>{localStorage.setItem(key,source);localStorage.setItem(main,'earlier-journey-preserved');},{key:EXPEDITION_SAVE_KEY,source:originalRaw,main:SAVE_KEY});
  await page.goto('/living-dungeon/deeper');
  await expect(page.getByRole('button',{name:'Continue from Echo'})).toBeVisible();
  await page.getByRole('button',{name:'Continue from Echo'}).click();
  await expect(page.getByText('Your earlier journey is copied here. The original remains untouched.')).toBeVisible();
  expect((await world(page)).room).toBe(3);expect((await world(page)).won).toBe(false);
  expect(await raw(page,EXPEDITION_SAVE_KEY)).toBe(originalRaw);
  expect(await raw(page,SAVE_KEY)).toBe('earlier-journey-preserved');
  const copied=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await raw(page)).toBe(copied);
});

test('Flooded Works powers the Old Lift through real repairs and shows its changing state',async({page},info)=>{
  test.setTimeout(120_000);
  const source=expandedSave('echo',false),sourceRaw=JSON.stringify(source);
  let save:Save=continueDeeperSave(source);
  save=expandedStep(save,open('echo-door'));
  save=expandedStep(save,travelProposal(restoreSave(save)!,6));
  await page.addInitScript(({key,value,sourceKey,source})=>{localStorage.setItem(key,value);localStorage.setItem(sourceKey,source);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:DEEPER_SAVE_KEY,value:JSON.stringify(save),sourceKey:EXPEDITION_SAVE_KEY,source:sourceRaw});
  await page.route('**/api/living-dungeon/journey',route=>{
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
    const text=String(b.text).toLowerCase();
    const action=text.includes('pump')?p([e({kind:'repair',target:'works-pump',materials:['works-timber']})]):text.includes('turn')?p([e({kind:'tag',target:'works-sluice',tag:'open',enabled:true})]):text.includes('wedge')?p([e({kind:'brace',target:'works-sluice',materials:['works-spar']})]):p([e({kind:'tag',target:'works-exit',tag:'open',enabled:true})]);
    return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});
  });
  await page.goto('/living-dungeon/deeper');await expect(page.getByLabel('The room as it is now')).toBeVisible();
  await expect(page.getByRole('button',{name:'Inspect Broken water pump'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Inspect Sluice wheel'})).toBeVisible();
  await expect(page.getByText('Floodwater blocks the passage',{exact:false})).toBeVisible();
  await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('flooded-works-before.png')});
  for(const words of ['Repair the pump with its loose timber and my hammer.','Turn the sluice wheel.','Wedge the sluice with the loose spar.','Open the exit to the lift.']){await compose(page,words);await finishAction(page);}
  expect((await world(page)).room).toBe(6);expect((await world(page)).things.find(t=>t.id==='works-sluice')!.tags).toContain('open');
  await expect(page.getByText('Water power reaches the Old Lift',{exact:false})).toBeVisible();
  await expect(page.getByRole('button',{name:'Inspect Working water pump'})).toBeVisible();
  await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('flooded-works-drained.png')});
  await travelTo(page,'Explore The Old Lift');await finishAction(page);expect((await world(page)).room).toBe(8);
  await expect(page.getByRole('button',{name:'Inspect Lift winch'})).toBeVisible();
  await expect(page.getByText('Old Lift: ready to rise')).toBeVisible();
  await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('old-lift.png')});
  expect(await raw(page,EXPEDITION_SAVE_KEY)).toBe(sourceRaw);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  if(onPhone(page)){await openPanel(page,'travel');await expect(page.getByRole('button',{name:'Leave for the surface · finish this journey'})).toBeVisible();}
});

test('the Beast Pens offer a complete social route through Thud and his finite harness',async({page},info)=>{
  test.setTimeout(120_000);
  const source=expandedSave('echo',false),sourceRaw=JSON.stringify(source);
  let save:Save=continueDeeperSave(source);
  save=expandedStep(save,open('echo-door'));
  save=expandedStep(save,travelProposal(restoreSave(save)!,7));
  await page.addInitScript(({key,value,sourceKey,source})=>{localStorage.setItem(key,value);localStorage.setItem(sourceKey,source);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:DEEPER_SAVE_KEY,value:JSON.stringify(save),sourceKey:EXPEDITION_SAVE_KEY,source:sourceRaw});
  await page.route('**/api/living-dungeon/journey',route=>{
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!,text=String(b.text).toLowerCase();
    const action=text.includes('repair')?p([e({kind:'repair',target:'lift-winch',materials:['pens-harness']})]):text.includes('release')?p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})]):text.includes('trust')?p([e({kind:'tag',target:'thud',tag:'friendly',enabled:true})],{risk:'uncertain'}):text.includes('harness')?p([e({kind:'move',target:'pens-harness',place:'player'})]):text.includes('exit')?p([e({kind:'tag',target:'pens-exit',tag:'open',enabled:true})]):p([e({kind:'move',target:'pens-bar',place:'player'})]);
    return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});
  });
  await page.goto('/living-dungeon/deeper');await expect(page.getByRole('button',{name:'Inspect Thud'})).toBeVisible();
  await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('beast-pens.png')});
  for(const words of ['Take the loose iron bar.','Release Thud using the iron bar.','Earn Thud’s trust now that he is free.','Ask for the hauling harness and take it with his permission.','Open the exit to the lift.']){await compose(page,words);await finishAction(page);}
  expect((await world(page)).things.find(t=>t.id==='pens-harness')?.place).toBe('player');
  await travelTo(page,'Explore The Old Lift');await finishAction(page);expect((await world(page)).room).toBe(8);
  await compose(page,'Repair the winch with Thud’s harness.');await finishAction(page);
  await expect(page.getByRole('button',{name:'Inspect Working lift winch'})).toBeVisible();
  await expect(page.getByText('Old Lift: ready to rise')).toBeVisible();
  expect(await raw(page,EXPEDITION_SAVE_KEY)).toBe(sourceRaw);
});

test('new rooms keep their controls and route readable at narrow and landscape sizes',async({page},info)=>{
  test.setTimeout(120_000);
  let save:Save=continueDeeperSave(expandedSave('echo',false));
  save=expandedStep(save,open('echo-door'));
  save=expandedStep(save,travelProposal(restoreSave(save)!,6));
  await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:DEEPER_SAVE_KEY,value:JSON.stringify(save)});
  await page.goto('/living-dungeon/deeper');
  for(const size of [{width:320,height:700},{width:390,height:844},{width:844,height:390},{width:932,height:430}]){
    await page.setViewportSize(size);
    await expect(page.getByLabel('The room as it is now')).toBeVisible();
    await expect(page.getByRole('button',{name:'Open journey'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await page.getByLabel('The room as it is now').screenshot({path:info.outputPath(`works-${size.width}x${size.height}.png`)});
  }
});
