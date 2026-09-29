import {test,expect,type Page} from '@playwright/test';
import recorded from '../fixtures/material-reuse-dialogue.json';
import {heldGateSave} from '../fixtures/material-reuse';
import {restoreSave,SAVE_KEY,GUIDE_SAVE_KEY,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/side-trip';
import {activeHold,helperProposal} from '../../app/living-dungeon/journey/milo-help';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../../app/living-dungeon/journey/navigation';
import {compose,finishAction,closePanel} from './journey-navigation';
const raw=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
const read=async(page:Page)=>restoreSave(JSON.parse((await raw(page))!))!;
const room=(page:Page)=>page.getByLabel('The room as it is now');
test('reuse one rope, change Milo’s task, stop after pickup, then resume the actual handover',async({page},info)=>{
 test.setTimeout(100000);const save=heldGateSave(),original=restoreSave(save)!;
 await page.addInitScript(({save,key,other})=>{
  if(!sessionStorage.getItem('reuse-seeded')){localStorage.setItem(key,JSON.stringify(save));for(const k of other)localStorage.setItem(k,'preserved-'+k);sessionStorage.setItem('reuse-seeded','yes');}
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{save,key:GUIDE_SAVE_KEY,other:[SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY]});
 const actions=[...recorded.map(r=>r.proposal as Proposal),helperProposal('bring','bell')];let calls=0;
 await page.route('**/api/living-dungeon/journey',route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;return route.fulfill({json:{source:'ai',proposal:actions[calls++],revision:w.turn,runId:w.runId,requestId:b.requestId}});});
 await page.goto('/living-dungeon/learn');await expect(room(page)).toBeVisible();
 await compose(page,recorded[0].text);await finishAction(page);await closePanel(page);
 let w=await read(page);expect(activeHold(w)).toBe(false);expect(w.things.find(t=>t.id==='door')!.tags).not.toContain('open');
 expect(w.living!.links.some(a=>a.material==='rope'&&a.target==='bell')).toBe(true);
 await expect(room(page).getByRole('img',{name:/Milo holds the gate/})).not.toBeVisible();
 await room(page).screenshot({path:info.outputPath('rope-reused.png')});
 await compose(page,recorded[1].text);await finishAction(page);await closePanel(page);w=await read(page);
 expect(w.things.find(t=>t.id==='rope')!.place).toBe('player');expect(w.living!.links.some(a=>a.material==='rope')).toBe(false);expect(w.helper!.item).toBe('bell');
 for(let n=0;n<12&&(await read(page)).things.find(t=>t.id==='bell')!.place!=='milo';n++){await page.getByRole('button',{name:'Wait for Milo',exact:true}).click();await finishAction(page);}
 const collected=await read(page);expect(collected.things.find(t=>t.id==='bell')!.place).toBe('milo');expect(collected.helper!.status).toBe('working');
 const turn=collected.turn;await page.getByRole('group',{name:/^Room floor/}).focus();await page.keyboard.press('ArrowLeft');
 expect((await read(page)).turn).toBe(turn);expect((await read(page)).helper).toEqual(collected.helper);
 const beforeStop=await read(page);await page.getByRole('button',{name:'Stop Milo',exact:true}).click();await finishAction(page);
 w=await read(page);expect(w.helper!.status).toBe('cancelled');expect(w.things.find(t=>t.id==='bell')!.place).toBe('milo');expect(roomLayout(w).pointFor('milo')).toEqual(roomLayout(beforeStop).pointFor('milo'));
 const stopped=await raw(page);await page.reload();await expect(room(page)).toBeVisible();expect(await raw(page)).toBe(stopped);
 await compose(page,'Milo, bring me the bell you are carrying.');await finishAction(page);await closePanel(page);
 for(let n=0;n<12&&(await read(page)).helper!.status!=='done';n++){await page.getByRole('button',{name:'Wait for Milo',exact:true}).click();await finishAction(page);}
 w=await read(page);expect(w.helper!.status).toBe('done');expect(w.things.find(t=>t.id==='bell')!.place).toBe('player');expect(w.things.find(t=>t.id==='rope')!.place).toBe('player');
 expect(floorDistance(roomLayout(w).pointFor('milo'),roomLayout(w).pointFor('player'))).toBeLessThanOrEqual(12.1);
 expect(w.lastSound).toEqual(original.lastSound);for(const id of ['rope','bell'])expect(w.things.filter(t=>t.id===id)).toHaveLength(1);
 await room(page).screenshot({path:info.outputPath('bell-delivered.png')});const delivered=await raw(page);await page.getByRole('button',{name:'Replay room action',exact:true}).click();await finishAction(page);expect(await raw(page)).toBe(delivered);
 for(const k of [SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY])expect(await page.evaluate(k=>localStorage.getItem(k),k)).toBe('preserved-'+k);
 expect(calls).toBe(3);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
