import {test,expect,type Page} from '@playwright/test';
import {restoreSave,HEART_SAVE_KEY,DEEPER_SAVE_KEY,travelProposal,type Proposal} from '../../app/living-dungeon/journey/engine';
import {heartSave,deeperLiftSave} from '../fixtures/heart-journey';
import {expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,travelTo,openPanel,onPhone} from './journey-navigation';

const raw=(page:Page,key=HEART_SAVE_KEY)=>page.evaluate(slot=>localStorage.getItem(slot),key);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
async function install(page:Page,room:number){
 let save=heartSave(room===11?9:room);
 if(room===11){save=expandedStep(save,p([e({kind:'tag',target:'foundry-exit',tag:'open',enabled:true})]));save=expandedStep(save,travelProposal(restoreSave(save)!,11));}
 await page.addInitScript(({key,value})=>{localStorage.setItem(key,value);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{key:HEART_SAVE_KEY,value:JSON.stringify(save)});
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON(),w=restoreSave(b.save)!,text=String(b.text).toLowerCase();let action:Proposal;
  if(text.includes('tongs'))action=p([e({kind:'move',target:'foundry-tongs',place:'player'})]);
  else if(text.includes('cool'))action=p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]);
  else if(text.includes('repair'))action=p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]);
  else if(text.includes('heat guard'))action=p([e({kind:'craft',name:'Heat guard',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','portable','tool'],text:'An insulated fitted metal guard.',place:'player'})]);
  else if(text.includes('gift'))action=p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'});
  else if(text.includes('cooperate'))action=p([e({kind:'tag',target:'overseer',tag:'friendly',enabled:true})],{risk:'uncertain'});
  else if(text.includes('stop'))action=p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]);
  else if(text.includes('routes'))action=p([e({kind:'tag',target:'heart-manifold',tag:'open',enabled:true})]);
  else action=p([e({kind:'tag',target:w.room===9?'foundry-exit':'office-exit',tag:'open',enabled:true})]);
  return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});
 });
 await page.goto('/living-dungeon/heart');await expect(page.getByLabel('The room as it is now')).toBeVisible();
}

test('a finished Old Lift journey copies into chapter three and keeps every original slot intact',async({page})=>{
 test.setTimeout(180_000);
 const source=JSON.stringify(deeperLiftSave(true));
 await page.addInitScript(({key,source})=>localStorage.setItem(key,source),{key:DEEPER_SAVE_KEY,source});
 await page.goto('/living-dungeon/heart');await page.getByRole('button',{name:'Continue from the Old Lift',exact:true}).click();
 await expect(page.getByText('Your earlier journey is copied here. The original remains untouched.')).toBeVisible();
 expect((await world(page)).room).toBe(8);expect((await world(page)).won).toBe(false);expect(await raw(page,DEEPER_SAVE_KEY)).toBe(source);
 const copy=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await raw(page)).toBe(copy);expect(await raw(page,DEEPER_SAVE_KEY)).toBe(source);
 if(onPhone(page))await openPanel(page,'travel');
 await expect(page.getByRole('button',{name:'Explore The Broken Foundry'})).toBeVisible();await expect(page.getByRole('button',{name:'Explore The Overseer’s Office'})).toBeVisible();
});

for(const [room,inspection] of [[9,'Inspect Cracked forge'],[10,'Inspect The Overseer'],[11,'Inspect Escape manifold']] as const)test(`chapter three room ${room} stays usable at narrow, landscape and larger text sizes`,async({page},info)=>{
 test.setTimeout(120_000);await install(page,room);
 for(const size of [{width:320,height:700},{width:390,height:844},{width:844,height:390},{width:932,height:430}]){
  await page.setViewportSize(size);
  await expect(page.getByLabel('The room as it is now')).toBeVisible();await expect(page.getByRole('button',{name:inspection,exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Open journey'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.getByLabel('The room as it is now').screenshot({path:info.outputPath(`room-${room}-${size.width}x${size.height}.png`)});
 }
 await page.setViewportSize({width:320,height:700});await page.addStyleTag({content:'html{font-size:200%!important}'});
 await page.getByRole('button',{name:inspection,exact:true}).click();
 const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.screenshot({path:info.outputPath(`room-${room}-larger-text.png`)});
});

test('the Foundry reaches the Heart independently and the room shows both real outcomes',async({page},info)=>{
 test.setTimeout(240_000);await install(page,9);
 await expect(page.getByRole('button',{name:'Inspect Cracked forge'})).toBeVisible();
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('foundry-before.png')});
 for(const words of ['Take the forge tongs.','Cool the basin with the cooling flask.','Repair the forge with its patch.','Make a heat guard from the iron blank and insulating cloth.','Open the passage.']){await compose(page,words);await finishAction(page);}
 await expect(page.getByText('Forge: ready to shape equipment')).toBeVisible();
 await travelTo(page,'Explore The Dungeon Heart');await finishAction(page);
 expect((await world(page)).visited).not.toContain(10);
 for(const words of ['Open the escape routes.','Stop the machinery.']){await compose(page,words);await finishAction(page);}
 await expect(page.getByText('Escape routes: open · Machinery: stopped')).toBeVisible();
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('heart-stopped.png')});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await travelTo(page,'Leave for the surface · finish this journey');await finishAction(page);expect((await world(page)).won).toBe(true);
});

test('the Office independently supplies actual authority and a distinct character portrait',async({page},info)=>{
 test.setTimeout(240_000);await install(page,10);
 await page.getByRole('button',{name:'Inspect The Overseer',exact:true}).click();
 await expect(page.getByRole('img',{name:'Portrait of The Overseer'})).toBeVisible();
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('office-before.png')});
 for(const words of ['Negotiate the seal as a gift.','Persuade the Overseer to cooperate.','Open the passage.']){await compose(page,words);await finishAction(page);}
 expect((await world(page)).things.find(t=>t.id==='control-seal')?.place).toBe('player');
 await travelTo(page,'Explore The Dungeon Heart');await finishAction(page);expect((await world(page)).visited).not.toContain(9);
 await compose(page,'Open the escape routes.');await finishAction(page);
 await expect(page.getByText('Escape routes: open · Machinery: running')).toBeVisible();
 await page.getByLabel('The room as it is now').screenshot({path:info.outputPath('heart-running.png')});
});
