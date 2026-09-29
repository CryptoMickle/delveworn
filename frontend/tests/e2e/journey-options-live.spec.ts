import {writeFile} from 'node:fs/promises';
import {test,expect} from '@playwright/test';
import {SAVE_KEY,GUIDE_SAVE_KEY,restoreSave,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {compose,closePanel,finishAction} from './journey-navigation';

test('real English options survive selection, why, inspection and walking before do it',async({page},info)=>{
 test.skip(process.env.LIVING_REAL_OPTIONS!=='true','Explicitly authorized five-question synthetic AI conversation');test.setTimeout(180000);
 await page.addInitScript(({main,expanded})=>{localStorage.setItem(main,'options-main-preserved');localStorage.setItem(expanded,'options-expanded-preserved');crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{main:SAVE_KEY,expanded:EXPEDITION_SAVE_KEY});
 await page.route('**/api/living-dungeon/speak',r=>r.fulfill({status:503,json:{message:'No speech needed in this written conversation test.'}}));
 await page.goto('/living-dungeon/learn');
 const read=async()=>restoreSave(JSON.parse((await page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY))!))!;
 const results:unknown[]=[];let last=0;
 async function ask(text:string){
  if(last)await page.waitForTimeout(Math.max(0,12000-(Date.now()-last)));last=Date.now();
  const response=page.waitForResponse(r=>r.url().endsWith('/api/living-dungeon/journey')&&r.request().method()==='POST');
  await compose(page,text);const r=await response,b=await r.json();results.push({text,status:r.status(),ms:Date.now()-last,timing:r.headers()['server-timing'],reply:b});
  await writeFile(info.outputPath('synthetic-conversation.json'),JSON.stringify(results,null,2));
  expect(r.status()).toBe(200);expect(b.proposal?.status,JSON.stringify(b)).toBe('ready');await finishAction(page);return b.proposal as Proposal;
 }
 for(const text of ['Explain two options: ring the bell where it is, or move it to the entrance and ring it there. Just advice.','The second one, but do not do anything yet.','Why?']){
  const p=await ask(text);expect(p.effects.every(e=>e.kind==='reflect')).toBe(true);expect((await read()).turn).toBe(0);expect((await read()).lastSound).toBeNull();
 }
 await closePanel(page);await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await closePanel(page);
 const floor=page.getByRole('group',{name:/^Room floor\./});await floor.scrollIntoViewIfNeeded();const b=(await floor.boundingBox())!;await page.mouse.click(b.x+b.width*.20,b.y+b.height*.61);
 await expect(page.getByRole('button',{name:'Inspect You',exact:true})).not.toHaveAttribute('data-walking','true');expect((await read()).turn).toBe(0);
 await ask('Do it.');const acted=await read();expect(acted.turn).toBeGreaterThan(0);expect(acted.things.find(t=>t.id==='bell')!.place).toBe('entry');expect(acted.lastSound?.source).toBe('bell');expect(acted.things.find(t=>t.id==='milo')!.tags).toContain('bound');
 const answer=await ask('What did we just do?');expect(answer.effects.every(e=>e.kind==='reflect')).toBe(true);expect((await read()).turn).toBe(acted.turn);
 expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('options-main-preserved');expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe('options-expanded-preserved');
 await page.screenshot({path:info.outputPath('options-result.png')});await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect((await read()).lastSound?.source).toBe('bell');
});
