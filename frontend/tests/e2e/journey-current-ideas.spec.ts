import {test,expect,type Page} from '@playwright/test';
import {restoreSave,HEART_SAVE_KEY,DEEPER_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,travelProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {heartSave} from '../fixtures/heart-journey';
import {expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p,open} from '../fixtures/journey';
import {openPanel,closePanel,finishAction,onPhone} from './journey-navigation';

const protectedSlots=Object.fromEntries([DEEPER_SAVE_KEY,SAVE_KEY,GUIDE_SAVE_KEY,EXPEDITION_SAVE_KEY,SIDE_SAVE_KEY].map(key=>[key,`current-ideas-preserve-${key}`]));
const words=(page:Page)=>page.getByLabel('Describe your action and what you hope it will do.');
const examples=(page:Page)=>page.locator('details').filter({has:page.locator('summary',{hasText:'Need a starting idea?'})});
const raw=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),HEART_SAVE_KEY);
const gift=p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'});
const fit=p([e({kind:'brace',target:'office-register',materials:['control-seal']})]);
const detach=p([e({kind:'detach',target:'control-seal'})]);
const craft=p([e({kind:'craft',name:'Heat guard',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','portable','tool'],text:'A fitted insulated metal guard.',place:'player'})]);
async function install(page:Page,save:Save,actions:Record<string,Proposal>){
 await page.addInitScript(({key,value,protectedSlots})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,value);
  for(const [key,value]of Object.entries(protectedSlots))if(!localStorage.getItem(key))localStorage.setItem(key,value);
  crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
 },{key:HEART_SAVE_KEY,value:JSON.stringify(save),protectedSlots});
 const calls:string[]=[];
 await page.route('**/api/living-dungeon/journey',route=>{
  const b=route.request().postDataJSON(),w=restoreSave(b.save)!;calls.push(b.text);
  const action=actions[b.text];expect(action,`Unexpected request: ${b.text}`).toBeDefined();
  return route.fulfill({json:{source:'ai',proposal:action,revision:w.turn,runId:w.runId,requestId:b.requestId}});
 });
 await page.goto('/living-dungeon/heart');await expect(page.getByLabel('The room as it is now')).toBeVisible();return calls;
}
async function showIdeas(page:Page){
 await openPanel(page,'rook');
 const again=page.getByRole('button',{name:'Try another idea',exact:true});if(await again.isVisible())await again.click();
 if(await examples(page).getAttribute('open')===null)await examples(page).locator('summary').click();
}
async function selectIdea(page:Page,text:string){
 await examples(page).getByRole('button',{name:text,exact:true}).click();await expect(words(page)).toHaveValue(text);
 if(onPhone(page))await expect(words(page)).toBeInViewport();
}
async function perform(page:Page){await page.getByRole('button',{name:'Try this',exact:true}).click();await finishAction(page);await showIdeas(page);}
async function reload(page:Page){
 const before=await raw(page);await page.reload();await expect(page.getByLabel('The room as it is now')).toBeVisible();expect(await raw(page)).toBe(before);
 for(const [key,value]of Object.entries(protectedSlots))expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(value);
 await showIdeas(page);
}
async function snapshot(page:Page,path:string){
 await page.getByRole('group',{name:/^Room floor/}).evaluate(async room=>{
  const background=getComputedStyle(room).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
  const sources=[background,...Array.from(room.querySelectorAll<SVGImageElement>('image'),image=>image.href.baseVal),...Array.from(document.images,image=>image.currentSrc||image.src)].filter((src):src is string=>!!src);
  await Promise.all([...new Set(sources)].map(async src=>{const image=new Image();image.src=src;await image.decode();}));
 });
 await examples(page).scrollIntoViewIfNeeded();await page.screenshot({path});
}

test('working forge suggestions fill an editable draft without acting, then follow consumed materials and reload',async({page},info)=>{
 test.setTimeout(180_000);let save=heartSave(9);
 for(const action of [
  p([e({kind:'move',target:'foundry-tongs',place:'player'})]),
  p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]),
  p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]),
 ])save=expandedStep(save,action);
 const make='Make a heat guard from the spare iron blank and insulating cloth. Keep my working tools and carry the guard.';
 const calls=await install(page,save,{[make]:craft});const before=await raw(page);await showIdeas(page);
 await expect(words(page)).toHaveAttribute('placeholder',make);await expect(examples(page)).not.toContainText('Repair the forge');
 await selectIdea(page,make);expect(calls).toEqual([]);expect(await raw(page)).toBe(before);
 await expect(words(page)).not.toBeFocused(); // Choosing an example must not summon the phone keyboard.
 await words(page).fill('Use my own idea instead.');await closePanel(page);await showIdeas(page);await expect(words(page)).toHaveValue('Use my own idea instead.');
 await selectIdea(page,make);await perform(page);expect(calls).toEqual([make]);
 await expect(examples(page)).not.toContainText('spare iron blank');await expect(examples(page)).not.toContainText('insulating cloth');
 await expect(words(page)).toHaveAttribute('placeholder','What could we do with Heat guard? Give me ideas without acting.');
 await reload(page);await expect(examples(page)).toContainText('What could we do with Heat guard?');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await snapshot(page,info.outputPath('ideas-after-crafting.png'));
});

test('office suggestions follow a real gift, fitted seal and pickup from the desk',async({page},info)=>{
 test.setTimeout(180_000);
 const ask='Ask the Overseer what he wants in exchange for the control seal.';
 const register='Fit the control seal into the emergency register. Leave it fitted there.';
 const take='Take the control seal out of the register and carry it with us.';
 // A negotiated gift is seeded as a recorded action, not inferred from asking about terms.
 const save=expandedStep(heartSave(10),gift);
 await install(page,save,{[register]:fit,[take]:detach,'Put the control seal on the desk.':p([e({kind:'move',target:'control-seal',place:'table'})])});
 await showIdeas(page);await expect(examples(page)).not.toContainText(ask);await selectIdea(page,register);await perform(page);
 await expect(examples(page)).not.toContainText(register);await selectIdea(page,take);await perform(page);
 await words(page).fill('Put the control seal on the desk.');await perform(page);
 await expect(words(page)).toHaveAttribute('placeholder','Pick up the control seal.');await expect(examples(page)).not.toContainText(ask);
 await reload(page);await expect(words(page)).toHaveAttribute('placeholder','Pick up the control seal.');
 await snapshot(page,info.outputPath('ideas-after-seal-drop.png'));
});

test('Heart examples change after stopping and restarting machinery without silently changing escape routes',async({page})=>{
 test.setTimeout(180_000);let save=expandedStep(heartSave(10),gift);
 for(const action of [p([e({kind:'tag',target:'overseer',tag:'friendly',enabled:true})],{risk:'uncertain'}),open('office-exit')])save=expandedStep(save,action);
 save=expandedStep(save,travelProposal(restoreSave(save)!,11));
 const stop='Stop the machinery without breaking the governor or changing the escape routes.';
 const start='Restart the machinery without changing the escape routes.';
 const calls=await install(page,save,{[stop]:p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]),[start]:open('heart-governor')});
 await showIdeas(page);await selectIdea(page,stop);await perform(page);await expect(examples(page)).not.toContainText(stop);await selectIdea(page,start);await perform(page);
 await expect(examples(page)).not.toContainText(start);await expect(examples(page)).toContainText(stop);
 const w=restoreSave(JSON.parse((await raw(page))!))!;expect(w.things.find(t=>t.id==='heart-manifold')!.tags).not.toContain('open');
 expect(calls).toEqual([stop,start]);await reload(page);await expect(examples(page)).toContainText(stop);
});
