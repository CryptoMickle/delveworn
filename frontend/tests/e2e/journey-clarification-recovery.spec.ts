import {test,expect,type Page} from '@playwright/test';
import {handleJourney,journeyAiInternals} from '../../app/living-dungeon/journey/ai.server';
import {SAVE_KEY,GUIDE_SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {effect as e,proposal as p} from '../fixtures/journey';
import {compose,finishAction,closePanel,openPanel,onPhone} from './journey-navigation';
const field=(page:Page)=>page.getByLabel('Describe your action and what you hope it will do.');
const read=async(page:Page)=>{const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);return raw?restoreSave(JSON.parse(raw)):null;};
const blocked=p([e({kind:'tag',target:'milo',tag:'bound',enabled:false})],{understanding:'Open Milo’s chain without a key or a tool.',assumption:'The chain opens by hand.'});
const trade=p([e({kind:'agreement',target:'gary',name:'trade',materials:['cheese','key']})],{risk:'uncertain',understanding:'Trade your cheese for Gary’s key.'});
const rescue=p([e({kind:'tag',target:'milo',tag:'bound',enabled:false})],{understanding:'Free Milo with your key.'});
const counteroffer=p([e({target:'player',text:'What would you want for freeing Milo? I am only asking.'}),e({target:'gary',text:'Borrow my key, free the gnome, and return the key before you leave this room.'})],{garyDecision:'counteroffer',risk:'uncertain',understanding:'Ask Gary what his terms are without accepting them.'});
async function start(page:Page,highRoll=false){
 await page.addInitScript(({main,expanded,highRoll})=>{localStorage.setItem(main,'main-preserved');localStorage.setItem(expanded,'expanded-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(highRoll?0xffffffff:0);return a;}) as typeof crypto.getRandomValues;},{main:SAVE_KEY,expanded:EXPEDITION_SAVE_KEY,highRoll});
 await page.goto('/living-dungeon/learn');await expect(page.getByLabel('The room as it is now')).toBeVisible();
}
async function preserved(page:Page){expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('main-preserved');expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe('expanded-preserved');}
// Exercise the real server validation/repair pipeline and the real browser,
// with only upstream model output replaced. No external API calls or secrets.
async function interpreter(page:Page,pick:(text:string)=>Proposal){
 journeyAiInternals.clearCache();const requests:{text:string;conversation:{selected:string|null;turns:{attempt:string;question:string}[]}}[]=[];let providerCalls=0;
 await page.route('**/api/living-dungeon/journey',async route=>{
  const body=route.request().postDataJSON();requests.push(body);
  const response=await handleJourney(new Request(route.request().url(),{method:'POST',headers:{origin:new URL(route.request().url()).origin,'content-type':'application/json'},body:JSON.stringify(body)}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test-only'},authorize:async()=> 'allowed',fetchImpl:async()=>{providerCalls++;return Response.json({status:'completed',output_text:JSON.stringify(pick(body.text))});}});
  await route.fulfill({status:response.status,json:await response.json()});
 });
 return {requests,calls:()=>providerCalls};
}

test('blocked idea becomes a usable correction, then barter and rescue visibly change the room',async({page},info)=>{
 const original='Free Milo by opening his chain with my bare hands.';
 const trace=await interpreter(page,text=>text===original?blocked:text==='Then offer Gary my cheese for his key.'?trade:rescue);await start(page);
 await compose(page,original);await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();
 await expect(page.getByText(/chain.*key/).first()).toBeVisible();await expect(page.getByRole('button',{name:'Retry this idea',exact:true})).toHaveCount(0);
 await expect(field(page)).toHaveValue('');expect(await read(page)).toBeNull();expect(trace.calls()).toBe(2);
 await page.screenshot({path:info.outputPath('blocked-idea.png'),fullPage:false});
 await closePanel(page);await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);await openPanel(page,'rook');
 await field(page).fill('Then offer Gary my cheese for his key.');await page.getByRole('button',{name:'Try this',exact:true}).click();await finishAction(page);
 expect(trace.requests[1].conversation.turns[0].attempt).toBe(original);expect(trace.requests[1].conversation.turns[0].question).toMatch(/chain.*key/);
 const afterTrade=(await read(page))!;expect(afterTrade.turn).toBe(1);expect(itemOwner(afterTrade,'key')).toBe('player');expect(itemOwner(afterTrade,'cheese')).toBe('gary');
 await compose(page,'Use it to free Milo.');await finishAction(page);const afterRescue=(await read(page))!;
 expect(afterRescue.turn).toBe(2);expect(afterRescue.things.find(t=>t.id==='milo')!.tags).not.toContain('bound');
 await page.screenshot({path:info.outputPath('rescued-milo.png')});const saved=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY)).toBe(saved);await preserved(page);
});

test('hearing terms cannot fail a dice roll or grant a key, rescue, promise or passage',async({page},info)=>{
 await interpreter(page,()=>counteroffer);await start(page,true);await compose(page,'Gary, what are your terms? I am only asking.');await finishAction(page);
 const world=(await read(page))!;expect(world.turn).toBe(1);expect(world.alert).toBe(0);expect(world.garyPermission).toBe(false);expect(world.agreements).toEqual([]);
 expect(world.things.find(t=>t.id==='key')!.place).toBe('gary');expect(world.things.find(t=>t.id==='milo')!.tags).toContain('bound');expect(world.things.find(t=>t.id==='door')!.tags).not.toContain('open');
 await expect(page.getByLabel('Room outcome',{exact:true})).toContainText('Borrow my key');await page.screenshot({path:info.outputPath('gary-terms.png')});await preserved(page);
});


test('correcting Gary’s reversed promise preserves the deal and displays his own reply',async({page},info)=>{
 const question='Gary, what are your terms?',accept='I accept those terms. Lend me the key so I can free Milo.';
 const reversed=p([e({kind:'move',target:'key',place:'player'}),e({target:'gary',text:'Take the cheese. I promise to return your key before I leave this room.'})],{garyDecision:'accepts-deal',agreements:['return-key'],risk:'uncertain'});
 const correct={...reversed,effects:[reversed.effects[0],e({target:'gary',text:'Take my key. Remember your promise to return it before you leave.'})]};
 let rewrites=0;const trace=await interpreter(page,text=>text===question?counteroffer:++rewrites===1?reversed:correct);await start(page);
 await compose(page,question);await finishAction(page);await compose(page,accept);await finishAction(page);
 const world=(await read(page))!;expect(world.garyPermission).toBe(true);expect(world.agreements).toHaveLength(1);expect(world.things.find(t=>t.id==='key')!.place).toBe('player');expect(world.things.find(t=>t.id==='milo')!.tags).toContain('bound');
 expect(trace.calls()).toBe(3);
 const summary=page.getByLabel('Room outcome',{exact:true});
 if(onPhone(page))await summary.click();else await summary.getByRole('button',{name:'Full details',exact:true}).click();
 await expect(page.getByText('Gary: “Take my key. Remember your promise to return it before you leave.”',{exact:true})).toBeVisible();
 const raw=await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);expect(raw).not.toContain('I promise to return your key');
 await page.screenshot({path:info.outputPath('correct-speaker.png')});await preserved(page);
});


test('borrowing the key leaves rescue and gate opening for the player’s next request',async({page},info)=>{
 const request='I accept those terms. Lend me the key so I can free Milo.';
 const loan=p([e({kind:'move',target:'cheese',place:'gary'}),e({kind:'move',target:'key',place:'player'}),e({target:'gary',text:'Take my key. Bring it back before you leave.'})],{garyDecision:'accepts-deal',agreements:['return-key'],risk:'uncertain'});
 const excessive={...loan,effects:[...loan.effects,e({kind:'tag',target:'milo',tag:'bound',enabled:false}),e({kind:'tag',target:'door',tag:'open',enabled:true})]};
 let drafts=0;const trace=await interpreter(page,text=>text===request?++drafts===1?excessive:loan:rescue);await start(page);
 await compose(page,request);await finishAction(page);const borrowed=(await read(page))!;
 expect(trace.calls()).toBe(2);expect(borrowed.things.find(t=>t.id==='key')!.place).toBe('player');expect(itemOwner(borrowed,'key')).toBe('gary');expect(borrowed.things.find(t=>t.id==='milo')!.tags).toContain('bound');expect(borrowed.things.find(t=>t.id==='door')!.tags).not.toContain('open');
 await page.screenshot({path:info.outputPath('loan-before-rescue.png')});
 await compose(page,'Use the key to free Milo.');await finishAction(page);const freed=(await read(page))!;
 expect(freed.things.find(t=>t.id==='milo')!.tags).not.toContain('bound');expect(freed.things.find(t=>t.id==='door')!.tags).not.toContain('open');expect(freed.turn).toBeGreaterThan(borrowed.turn);await preserved(page);
});
