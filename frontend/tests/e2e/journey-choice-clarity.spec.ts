import {test,expect,type Page} from '@playwright/test';
import {restoreSave,travelProposal,newLivingSave} from '../../app/living-dungeon/journey/engine';
import {SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {heartSave,deeperLiftSave} from '../fixtures/heart-journey';
import {expandedSave,expandedStep} from '../fixtures/expanded-journey';

const keys=[SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,GUIDE_SAVE_KEY,SIDE_SAVE_KEY];
const stored=(page:Page)=>page.evaluate(keys=>Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)])),keys);
async function seed(page:Page,values:Record<string,string>){
  await page.addInitScript(values=>{if(!sessionStorage.getItem('choice-clarity-seeded')){for(const [key,value] of Object.entries(values))localStorage.setItem(key,value);sessionStorage.setItem('choice-clarity-seeded','yes');}},values);
}
const primary=(page:Page)=>page.getByRole('region',{name:'Find your own way through.',exact:true});
test.beforeEach(async({page})=>{
  await page.route('**/api/living-dungeon/**',route=>{throw new Error(`Entry must not call a game provider: ${route.request().url()}`);});
});

test('an empty device has one main journey starting in the Watch Room, with earlier routes available separately',async({page},info)=>{
  await page.goto('/living-dungeon/journeys');
  await expect(primary(page).getByRole('link',{name:'Start your journey',exact:true})).toBeVisible();
  await expect(primary(page)).toContainText('Begin in the Watch Room.');
  await expect(page.getByRole('link',{name:'Start expanded journey',exact:true})).not.toBeVisible();
  await expect(page.getByRole('link',{name:/Start or continue from/})).toHaveCount(0);
  const before=await stored(page);expect(Object.values(before).every(value=>value===null)).toBe(true);
  await page.getByText('Earlier journeys',{exact:true}).click();
  for(const href of ['/living-dungeon/deeper','/living-dungeon/adventure','/living-dungeon','/living-dungeon/learn','/living-dungeon/side-trip'])await expect(page.locator(`a[href="${href}"]`)).toBeVisible();
  await page.getByText('Earlier journeys',{exact:true}).click();
  await page.screenshot({path:info.outputPath('new-player-choices.png'),fullPage:true});
  await primary(page).getByRole('link',{name:'Start your journey',exact:true}).click();
  await expect(page.getByLabel('The room as it is now')).toContainText('The Watch Room');
  expect(await stored(page)).toEqual(before);
});

for(const finished of [false,true])test(`${finished?'completed':'active'} main journey opens its actual state without replacing any saved slot`,async({page})=>{
  const source=heartSave(finished?8:9),save=finished?expandedStep(source,travelProposal(restoreSave(source)!,4)):source;
  const values:Record<string,string>={[HEART_SAVE_KEY]:JSON.stringify(save),[SAVE_KEY]:'earlier-protected',[EXPEDITION_SAVE_KEY]:'expanded-protected',[DEEPER_SAVE_KEY]:'deeper-protected',[GUIDE_SAVE_KEY]:'practice-protected',[SIDE_SAVE_KEY]:'side-protected'};
  await seed(page,values);await page.goto('/living-dungeon/journeys');
  await expect(primary(page).getByRole('link',{name:'Open Heart journey',exact:true})).toBeVisible();
  await expect(primary(page).getByRole('link',{name:'Start your journey',exact:true})).toHaveCount(0);
  const before=await stored(page);expect(before).toEqual(values);
  await primary(page).getByRole('link',{name:'Open Heart journey',exact:true}).click();
  await expect(page.getByLabel('The room as it is now')).toContainText(finished?'The Old Lift':'The Broken Foundry');
  if(finished)await expect(page.getByRole('region',{name:'Keep exploring after your ending'})).toBeVisible();
  expect(await stored(page)).toEqual(before);
  await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await stored(page)).toEqual(before);
});

test('all historical routes remain accessible and do not create a main journey or alter their sources',async({page})=>{
  const values={[SAVE_KEY]:JSON.stringify(newLivingSave()),[EXPEDITION_SAVE_KEY]:JSON.stringify(expandedSave('won',false)),[DEEPER_SAVE_KEY]:JSON.stringify(deeperLiftSave(true)),[GUIDE_SAVE_KEY]:'practice-protected',[SIDE_SAVE_KEY]:'side-protected'};
  await seed(page,values);
  for(const [label,path,room] of [['Open saved four-room journey','/living-dungeon','The Watch Room'],['Open saved alcove journey','/living-dungeon/adventure','Echo’s Threshold'],['Open longer journey','/living-dungeon/deeper','The Old Lift']] as const){
    await page.goto('/living-dungeon/journeys');await expect(primary(page).getByRole('link',{name:'Start your journey',exact:true})).toBeVisible();
    await page.getByRole('link',{name:label,exact:true}).click();await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByLabel('The room as it is now')).toContainText(room);
    expect(await stored(page)).toEqual({...values,[HEART_SAVE_KEY]:null});
  }
});

test('unreadable main progress stays protected and the entry does not promise a fresh start',async({page})=>{
  await seed(page,{[HEART_SAVE_KEY]:'unreadable-main-progress'});await page.goto('/living-dungeon/journeys');
  await primary(page).getByRole('link',{name:'Open Heart journey',exact:true}).click();
  await expect(page.getByText(/saved data could not be read/).first()).toBeVisible();
  expect((await stored(page))[HEART_SAVE_KEY]).toBe('unreadable-main-progress');
});

test('blocked storage offers recovery wording instead of a promised new start',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked for test');}}));
  await page.goto('/living-dungeon/journeys');
  await expect(page.getByRole('status')).toContainText('Saved journeys could not be checked');
  await expect(primary(page).getByRole('link',{name:'Open main journey',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/^Start /})).toHaveCount(0);
});

test('choice cards fit larger text and narrow or landscape viewports',async({page},info)=>{
  await page.goto('/living-dungeon/journeys');await expect(primary(page)).toBeVisible();
  await page.getByText('Earlier journeys',{exact:true}).click();
  for(const viewport of [{width:320,height:700},{width:844,height:390}]){
    await page.setViewportSize(viewport);await page.addStyleTag({content:'html{font-size:200%!important}'});
    await expect(page.getByRole('link',{name:'Start your journey',exact:true})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await page.screenshot({path:info.outputPath(`choices-large-text-${viewport.width}.png`),fullPage:true});
  }
});

test('desktop opening shows the room sooner and presents its story once',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','Desktop header only.');
  await page.setViewportSize({width:1265,height:712});await page.goto('/living-dungeon/heart');
  const room=page.getByLabel('The room as it is now');await expect(room).toBeVisible();
  const story='Milo insists his map is right. Gary insists nobody leaves. Tilly wants to hear your idea.';
  await expect(page.getByText(story,{exact:true})).toHaveCount(1);
  const box=await room.boundingBox();expect(box?.y).toBeLessThan(350);
  await page.screenshot({path:info.outputPath('compact-desktop-opening.png')});
});
