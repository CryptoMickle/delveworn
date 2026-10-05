import {writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {restoreSave,newLivingSave,SAVE_KEY,GUIDE_SAVE_KEY,echoKnowledge,type Save} from '../../app/living-dungeon/journey/engine';
import {newExpandedSave,newSideSave,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {expandedSave,screen} from '../fixtures/expanded-journey';
import {open,wait} from '../fixtures/journey';
import {compose,finishAction,openPanel,closePanel,travelTo,onPhone} from './journey-navigation';
const main=JSON.stringify(newLivingSave()),side=JSON.stringify(newSideSave());
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),EXPEDITION_SAVE_KEY);
const world=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const room=(page:Page)=>page.getByLabel('The room as it is now');
async function seed(page:Page,save?:Save|string){
 await page.addInitScript(({main,side,save,keys})=>{if(!sessionStorage.getItem('expanded-seeded')){localStorage.setItem(keys.main,main);localStorage.setItem(keys.side,side);localStorage.setItem(keys.guide,'preserve-old-practice');if(save)localStorage.setItem(keys.expanded,typeof save==='string'?save:JSON.stringify(save));sessionStorage.setItem('expanded-seeded','yes');}crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;},{main,side,save,keys:{main:SAVE_KEY,side:SIDE_SAVE_KEY,guide:GUIDE_SAVE_KEY,expanded:EXPEDITION_SAVE_KEY}});
}
async function preserved(page:Page){expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe(main);expect(await page.evaluate(k=>localStorage.getItem(k),SIDE_SAVE_KEY)).toBe(side);expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe('preserve-old-practice');}
async function mock(page:Page){await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;const action=b.text==='screen'?screen:b.text==='open'?open('archive-door'):wait;return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});});}
test('a preserved direct expanded address still starts and resumes without replacing earlier slots',async({page},info)=>{
 await seed(page);await mock(page);await page.goto('/living-dungeon/journeys');await page.getByText('Earlier saved games',{exact:true}).click();await expect(page.getByRole('link',{name:'Open saved original four-room journey',exact:true})).toBeVisible();expect(await raw(page)).toBeNull();await preserved(page);
 await page.screenshot({path:info.outputPath('journey-choice.png'),fullPage:true});await expect(page.getByRole('link',{name:'Start expanded journey',exact:true})).toHaveCount(0);await page.goto('/living-dungeon/adventure');await page.waitForURL('**/living-dungeon/adventure');await page.waitForLoadState('load');await expect(room(page)).toBeVisible();await expect(room(page)).toContainText('The Watch Room');await expect(room(page)).toContainText('Chained · locked');await expect(page.getByRole('button',{name:'Inspect Supply hatch',exact:true})).toHaveCount(0);
 await compose(page,'Wait');await finishAction(page);expect(JSON.parse((await raw(page))!).version).toBe(13);expect((await world(page)).room).toBe(0);const saved=await raw(page);await preserved(page);
 await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(saved);await page.goto('/living-dungeon/journeys');await page.getByText('Earlier saved games',{exact:true}).click();await expect(page.getByRole('link',{name:'Open saved echo and the supply alcove',exact:true})).toBeVisible();await page.getByRole('link',{name:'Open saved original four-room journey',exact:true}).click();await page.waitForURL('**/living-dungeon/archive/original');await page.waitForLoadState('load');await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(saved);await preserved(page);

});
test('saved-game entry fits narrow screens, larger text and landscape',async({page},info)=>{
 await seed(page);await page.goto('/living-dungeon/journeys');await expect(page.getByRole('link',{name:'Start your journey',exact:true})).toBeVisible();
 for(const viewport of [{width:320,height:700},{width:812,height:375}]){await page.setViewportSize(viewport);await page.addStyleTag({content:'html{font-size:200%!important}'});await expect(page.getByRole('link',{name:'Start your journey',exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path:info.outputPath(`choices-${viewport.width}.png`),fullPage:true});}expect(await raw(page)).toBeNull();await preserved(page);
});
test('unreadable expanded save is protected, including when an attempt is made',async({page})=>{
 const bad=JSON.stringify(newSideSave());await seed(page,bad);await mock(page);await page.goto('/living-dungeon/adventure');await expect(room(page)).toBeVisible();await expect(page.getByText(/saved data could not be read/).first()).toBeVisible();await compose(page,'Wait');await finishAction(page);expect(await raw(page)).toBe(bad);await preserved(page);
});
test('alcove materials build a real screen and a delivered report follows the party to Echo',async({page},info)=>{
 test.setTimeout(180_000);await seed(page,expandedSave('archive'));await mock(page);await page.goto('/living-dungeon/adventure');await expect(room(page)).toBeVisible();await compose(page,'screen');await finishAction(page);expect((await world(page)).things.some(t=>t.name==='Alcove screen')).toBe(true);
 for(let i=0;i<15&&!echoKnowledge(await world(page)).includes('construction');i++){await compose(page,'Wait');await finishAction(page);}expect(echoKnowledge(await world(page))).toContain('construction');
 await compose(page,'open');await finishAction(page);await travelTo(page,'Go to Echo’s Threshold');await finishAction(page);await closePanel(page);await expect(page.getByLabel('Echo’s preparations')).toBeVisible();await room(page).screenshot({path:info.outputPath('expanded-echo.png')});await openPanel(page,'travel');await page.getByText('What the detour changed',{exact:true}).click();await expect(page.getByLabel('What the detour changed')).toContainText('Used or transformed');await expect(page.getByLabel('What the detour changed')).toContainText('In your satchel');await preserved(page);
});
test('real Tilly uses full journey history, builds with alcove supplies and explains Echo',async({page},info)=>{
 test.skip(process.env.LIVING_DUNGEON_LIVE_AI!=='1'||info.project.name!=='small-iphone-webkit','Explicit live test in isolated expanded save.');test.setTimeout(240_000);
 await seed(page,expandedSave('archive'));await page.goto('/living-dungeon/adventure');await expect(room(page)).toBeVisible();
 async function ask(words:string,label:string){const pending=page.waitForResponse(r=>r.url().endsWith('/api/living-dungeon/journey')&&r.request().method()==='POST');await compose(page,words);const reply=await(await pending).json();await writeFile(info.outputPath(label+'.json'),JSON.stringify(reply,null,2));expect(reply.source).toBe('ai');expect(reply.proposal.status).toBe('ready');for(const effect of reply.proposal.effects){if(effect.kind==='reflect'){expect(effect.text.trim()).toMatch(/[.!?]["”']?$/);expect(effect.text.trim()).not.toMatch(/(?:\.\.\.|…|[—–-])$/);}}return reply;}
 const recall=await ask('Tilly, how did we rescue Milo and what happened to the two keys we borrowed? Explain only, without taking an action.','rescue-and-loans');expect(recall.proposal.effects.every((x:{kind:string})=>x.kind==='reflect')).toBe(true);await finishAction(page);
 await ask('Build a portable wooden screen covered with the spare fabric and spare slats we took from the supply alcove. Put it in my satchel; leave the cord alone.','build');await finishAction(page);expect((await world(page)).things.some(t=>t.id==='spare-slats')).toBe(false);expect((await world(page)).things.some(t=>t.id==='spare-fabric')).toBe(false);
 // Deterministic wait/gate actions keep live AI calls bounded; the real craft, report delivery and travel still execute normally.
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:b.text==='open'?open('archive-door'):wait,revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 for(let i=0;i<15&&!echoKnowledge(await world(page)).includes('construction');i++){await compose(page,'Wait');await finishAction(page);}expect(echoKnowledge(await world(page))).toContain('construction');await compose(page,'open');await finishAction(page);await travelTo(page,'Go to Echo’s Threshold');await finishAction(page);await page.unroute('**/api/living-dungeon/journey');
 const reply=await ask('Tilly, what does Echo actually know about our screen, how did he learn it, and what other approach could we try? Explain only.','echo-recall');expect(reply.proposal.effects.every((x:{kind:string})=>x.kind==='reflect')).toBe(true);await finishAction(page);await page.screenshot({path:info.outputPath('live-expanded-echo.png'),fullPage:true});await preserved(page);
});

test('reset replaces only the expanded journey after confirmation',async({page})=>{
 await seed(page,{...newExpandedSave(),entries:[{proposal:wait,roll:0}]});await page.goto('/living-dungeon/adventure');await expect(room(page)).toBeVisible();expect((await world(page)).turn).toBe(1);const before=await raw(page);if(onPhone(page))await page.getByRole('button',{name:'Help and options',exact:true}).click();await page.getByRole('button',{name:'Start another approach',exact:true}).click();expect(await raw(page)).toBe(before);await page.getByRole('button',{name:'Yes, start a fresh journey',exact:true}).click();expect((await world(page)).turn).toBe(0);expect(JSON.parse((await raw(page))!).version).toBe(13);await preserved(page);
});
