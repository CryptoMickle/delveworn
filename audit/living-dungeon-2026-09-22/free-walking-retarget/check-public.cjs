const {chromium,webkit,devices,expect}=require('../../../frontend/node_modules/@playwright/test');
const fs=require('node:fs/promises'),path=require('node:path');
(async()=>{
 const results=[];
 for(const [name,engine,device] of [['desktop',chromium,{viewport:{width:1365,height:900}}],['iphone',webkit,devices['iPhone 13']]]){
  const browser=await engine.launch(),context=await browser.newContext(device),page=await context.newPage(),errors=[];let aiRequests=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/living-dungeon/journey'))aiRequests++;});
  try{
   await page.goto('https://delveworn.app/living-dungeon/learn');await page.waitForLoadState('networkidle');
   const floor=page.getByRole('group',{name:/^Room floor\./}),player=page.getByRole('button',{name:'Inspect You',exact:true}),key='delveworn:journey-tutorial:v1';
   const saved=()=>page.evaluate(k=>localStorage.getItem(k),key);
   const tap=async(left,top)=>{await floor.scrollIntoViewIfNeeded();const b=await floor.boundingBox();if(name==='iphone')await page.touchscreen.tap(b.x+b.width*left/100,b.y+b.height*top/100);else await page.mouse.click(b.x+b.width*left/100,b.y+b.height*top/100);};
   const pause=()=>player.evaluate(el=>{const a=el.getAnimations()[0];a.pause();a.currentTime=Number(a.effect.getTiming().duration)*.35;const b=el.parentElement.getBoundingClientRect(),s=getComputedStyle(el);return {left:parseFloat(s.left)/b.width*100,top:parseFloat(s.top)/b.height*100,width:parseFloat(s.width)/b.width*100};});
   await tap(80,85);await expect(player).toHaveAttribute('data-walking','true');const behind=await pause();
   await tap(behind.left,behind.top-10);expect(JSON.parse(await saved()).entries.at(-1).walk.top).toBeCloseTo(behind.top-10,0);
   const from=await pause();await tap(12,85);await expect(player.locator('[data-avatar-facing]')).toHaveAttribute('data-avatar-facing','left');
   const first=await player.evaluate(el=>el.getAnimations()[0].effect.getKeyframes()[0]);
   expect(parseFloat(first.left)).toBeCloseTo(from.left,1);expect(parseFloat(first.top)).toBeCloseTo(from.top,1);expect(parseFloat(first.width)).toBeCloseTo(from.width,1);
   const midway=await pause(),beforeInvalid=await saved();await tap(50,8);expect(await saved()).toBe(beforeInvalid);await floor.focus();await page.keyboard.press('ArrowRight');
   const redirected=JSON.parse(await saved());expect(redirected.entries).toHaveLength(1);expect(redirected.entries[0].walk.left).toBeCloseTo(midway.left+6,1);
   await expect(player).not.toHaveAttribute('data-walking','true');
   await page.emulateMedia({reducedMotion:'reduce'});const reached=[];
   for(const [left,top] of [[50,22],[7,60],[93,75],[50,88]]){
    await tap(left,top);await expect(player).not.toHaveAttribute('data-walking','true');const p=JSON.parse(await saved()).entries.at(-1).walk;expect(p.left).toBeCloseTo(left,0);expect(p.top).toBeCloseTo(top,0);reached.push(p);
    if(top===22)await page.getByLabel('The room as it is now').screenshot({path:path.join(__dirname,`public-${name}-back-wall.png`),scale:'css'});
   }
   await expect(page.getByText('Turn 0 · Suspicion 0/5',{exact:true})).toBeVisible();const raw=await saved();await page.reload();await expect(floor).toBeVisible();expect(await saved()).toBe(raw);
   expect(await page.evaluate(()=>localStorage.getItem('delveworn:journey:v1'))).toBeNull();expect(errors).toEqual([]);expect(aiRequests).toBe(0);
   results.push({name,retargetFrom:from,retargetStart:first,keyboardTarget:redirected.entries[0].walk,reached,reloadPreserved:true,turn:0,aiRequests,errors});
  }finally{await context.close();await browser.close();}
 }
 await fs.writeFile(path.join(__dirname,'public-check.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results.map(r=>({name:r.name,retarget:true,perimeter:r.reached.length,reloadPreserved:r.reloadPreserved,errors:r.errors}))));
})().catch(e=>{console.error(e);process.exitCode=1;});
