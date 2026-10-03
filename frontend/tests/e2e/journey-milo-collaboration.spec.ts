import {test,expect,type Page} from '@playwright/test';
import {restoreSave,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {roomLayout} from '../../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../../app/living-dungeon/journey/navigation';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {OPENING_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import captures from '../fixtures/milo-collaboration-live.json';
import {effect} from '../fixtures/journey';
import {compose,closePanel} from './journey-navigation';
const rows=captures as unknown as {request:{save:Save;text:string};proposal:Proposal;roll:number}[];
const keys=[SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,DEEPER_SAVE_KEY,HEART_SAVE_KEY,SIDE_SAVE_KEY],old='protected-synthetic-slot';
const scene=(page:Page)=>page.getByLabel('The room as it is now');
const raw=(page:Page)=>page.evaluate(k=>localStorage.getItem(k),OPENING_SAVE_KEY);
for(const index of [0,1])test(`Milo ${index===0?'helps at the ramp':'comes alongside before closure'} in the room`,async({page},info)=>{
 test.setTimeout(120_000);const row=rows[index],proposal=structuredClone(row.proposal),errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 if(index===0)proposal.effects.find(e=>e.kind==='fit-repair')!.kind='assist-repair';else proposal.effects.unshift(effect({kind:'help',target:'milo',name:'alongside',place:'player'}));
 await page.addInitScript(({save,key,keys,old,roll})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));for(const k of keys)localStorage.setItem(k,old);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(roll);return a;})as typeof crypto.getRandomValues;},{save:row.request.save,key:OPENING_SAVE_KEY,keys,old,roll:row.roll});
 await page.route('**/api/living-dungeon/**',async route=>{if(!route.request().url().endsWith('/journey'))return route.abort();const body=route.request().postDataJSON();await route.fulfill({json:{source:'ai',proposal,revision:restoreSave(body.save)!.turn,runId:body.save.runId,requestId:body.requestId}});});
 await page.goto('/living-dungeon/opening');await expect(scene(page)).toBeVisible();await compose(page,row.request.text);
 const controls=page.getByLabel('Room playback');await expect(controls).toBeVisible();const pause=controls.getByRole('button',{name:'Pause',exact:true});if(await pause.isVisible())await pause.click();await closePanel(page);
 let miloApproached=false,supportShown=false,closedAfterMilo=false;
 for(let n=0;n<60&&await scene(page).locator('[data-room-event]').count();n++){
  if(await scene(page).locator('[data-person-id="milo"][data-reaction="approach"]').count())miloApproached=true;
  const text=await scene(page).locator('[data-room-event]').innerText();
  if(index===0&&text.includes('steadies')){supportShown=true;expect(miloApproached).toBe(true);await scene(page).screenshot({path:info.outputPath('milo-support-before-repair.png')});}
  if(index===1&&await scene(page).locator('[data-room-event="closed"]').count()){closedAfterMilo=miloApproached;await scene(page).screenshot({path:info.outputPath('milo-alongside-before-closure.png')});}
  await controls.getByRole('button',{name:'Next',exact:true}).click();
 }
 expect(miloApproached).toBe(true);if(index===0)expect(supportShown).toBe(true);else expect(closedAfterMilo).toBe(true);
 const saved=await raw(page),w=restoreSave(JSON.parse(saved!))!,before=restoreSave(row.request.save)!;
 if(index===0){expect(w.attachments.filter(a=>a.material==='stores-boards')).toHaveLength(1);expect(itemOwner(w,'hammer')).toBe(itemOwner(before,'hammer'));expect(w.things.find(t=>t.id==='stores-door')!.tags).not.toContain('broken');expect(w.turn).toBe(before.turn+1);}
 else{expect(w.company?.beforeInteraction).toBe(true);expect(floorDistance(roomLayout(w).pointFor('player'),roomLayout(w).pointFor('milo'))).toBeLessThanOrEqual(12.1);expect(w.turn).toBe(before.turn+2);expect(w.things.find(t=>t.id==='conduit')!.tags).not.toContain('open');}
 await page.reload();await expect(scene(page)).toBeVisible();expect(await raw(page)).toBe(saved);expect(await page.evaluate(ks=>ks.map(k=>localStorage.getItem(k)),keys)).toEqual(keys.map(()=>old));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(errors).toEqual([]);await scene(page).screenshot({path:info.outputPath('milo-final.png')});
});
