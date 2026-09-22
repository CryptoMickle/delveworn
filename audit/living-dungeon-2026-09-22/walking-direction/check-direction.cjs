const {chromium,webkit,devices,expect}=require('../../../frontend/node_modules/@playwright/test');
const fs=require('node:fs/promises'),path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:3100',stage=base.includes('127.0.0.1')?'local':'public';
(async()=>{
 const reports=[];
 for(const [name,engine,device] of [['desktop',chromium,{viewport:{width:1365,height:900}}],['iphone',webkit,devices['iPhone 13']]]){
  const browser=await engine.launch(),context=await browser.newContext(device),page=await context.newPage(),errors=[];let aiRequests=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/living-dungeon/journey'))aiRequests++;});
  try{
   await page.goto(base+'/living-dungeon/learn');await page.waitForLoadState('networkidle');
   const floor=page.getByRole('group',{name:/^Room floor\./}),player=page.getByRole('button',{name:'Inspect You',exact:true});
   const body=player.locator('[data-avatar-facing]'),art=player.locator('[data-avatar-walking]');
   // Start at an exact point by keyboard, avoiding touchscreen subpixel differences.
   await page.emulateMedia({reducedMotion:'reduce'});await floor.focus();
   for(let i=0;i<6;i++)await page.keyboard.press('ArrowUp'); // entry (20,82) -> (20,46)
   await expect.poll(()=>player.evaluate(el=>parseFloat(el.style.top))).toBe(46);
   await page.emulateMedia({reducedMotion:'no-preference'});
   const routes=[];
   async function cross(left,top,facing,orientations,label){
    await floor.scrollIntoViewIfNeeded();const box=await floor.boundingBox();
    if(name==='iphone')await page.touchscreen.tap(box.x+box.width*left/100,box.y+box.height*top/100);else await page.mouse.click(box.x+box.width*left/100,box.y+box.height*top/100);
    await expect(art).toHaveAttribute('data-avatar-walking','true');
    const frames=await player.evaluate(el=>{const a=el.getAnimations()[0];a.pause();return a.effect.getKeyframes().map(f=>({left:parseFloat(f.left),top:parseFloat(f.top),offset:f.offset}));});
    expect(frames.length-1).toBe(orientations.length);
    const legs=[];
    for(let i=0;i<orientations.length;i++){
     await player.evaluate((el,progress)=>{const a=el.getAnimations()[0];a.currentTime=Number(a.effect.getTiming().duration)*progress;},(frames[i].offset+frames[i+1].offset)/2);
     await expect(body).toHaveAttribute('data-avatar-facing',facing);await expect(art).toHaveAttribute('data-avatar-orientation',orientations[i]);
     const mirror=await body.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a);expect(mirror).toBe(facing==='left'?-1:1);
     expect(await player.locator('b').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBe(1);
     legs.push({from:frames[i],to:frames[i+1],facing,orientation:orientations[i],mirror});
     if(label==='around-table-left'&&(i===0||i===orientations.length-1))await page.getByLabel('The room as it is now').screenshot({path:path.join(__dirname,`${stage}-${name}-${label}-${i}.png`),scale:'css'});
    }
    await player.evaluate(el=>el.getAnimations()[0].play());await expect(art).toHaveAttribute('data-avatar-walking','false');
    await expect(body).toHaveAttribute('data-avatar-facing',facing);await expect(art).toHaveAttribute('data-avatar-orientation',orientations.at(-1));
    routes.push({label,legs,stoppedAtArrival:true});
   }
   await cross(80,46,'right',['north','north','south'],'around-table-right');
   await cross(20,46,'left',['north','north','south'],'around-table-left');
   await cross(20,85,'left',['south'],'down');
   await cross(80,85,'right',['south'],'horizontal-right');
   await cross(20,85,'left',['south'],'horizontal-left');
   await cross(20,46,'left',['north'],'up');
   await page.emulateMedia({reducedMotion:'reduce'});await floor.focus();await page.keyboard.press('ArrowRight');
   await expect(body).toHaveAttribute('data-avatar-facing','right');
   const edge=await player.getAttribute('style');await page.keyboard.press('ArrowRight'); // blocked by table: no position or facing change
   expect(await player.getAttribute('style')).toBe(edge);await expect(body).toHaveAttribute('data-avatar-facing','right');
   await page.keyboard.press('ArrowDown');await expect(art).toHaveAttribute('data-avatar-walking','false');await expect(art).toHaveAttribute('data-avatar-orientation','south');await expect(body).toHaveAttribute('data-avatar-facing','right');
   expect(await page.evaluate(()=>localStorage.getItem('delveworn:journey:v1'))).toBeNull();expect(errors).toEqual([]);expect(aiRequests).toBe(0);
   reports.push({name,routes,reducedMotion:true,errors,aiRequests});
  }finally{await context.close();await browser.close();}
 }
 await fs.writeFile(path.join(__dirname,`${stage}-check.json`),JSON.stringify(reports,null,2));console.log(JSON.stringify(reports.map(r=>({name:r.name,routes:r.routes.length,reducedMotion:r.reducedMotion,errors:r.errors}))));
})().catch(e=>{console.error(e);process.exitCode=1;});
