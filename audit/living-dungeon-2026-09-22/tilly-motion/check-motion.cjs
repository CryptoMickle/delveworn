const { chromium, webkit, devices, expect } = require(process.cwd() + '/frontend/node_modules/@playwright/test');
const fs = require('node:fs/promises');
const out = process.cwd() + '/audit/living-dungeon-2026-09-22/tilly-motion';
const base = process.argv[2] || 'http://127.0.0.1:3100';
(async () => {
 const report=[];
 for(const [name,engine,device] of [['desktop',chromium,{viewport:{width:1365,height:900}}],['iphone',webkit,devices['iPhone 13']]]) {
  const browser=await engine.launch();const context=await browser.newContext({...device,reducedMotion:'no-preference'});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try {
   for(const route of ['learn','tutorial']) {
    await page.goto(base+'/living-dungeon/'+route); const fairy=page.locator('[data-fairy-motion]').first();await expect(fairy).toBeVisible();await page.waitForLoadState('networkidle');
    const sample=()=>fairy.evaluate(el=>el.getAnimations({subtree:true}).map(a=>({name:a.animationName,time:a.currentTime,matrix:getComputedStyle(a.effect.target).transform})));
    const first=await sample();await page.waitForTimeout(280);const second=await sample();expect(first.length).toBe(3);expect(second.map(a=>a.matrix)).not.toEqual(first.map(a=>a.matrix));
    if(route==='learn') {
     await page.screenshot({path:`${out}/${name}-room.png`,scale:'css'});
     if(name==='desktop') {
      await fairy.evaluate(el=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','-120 -120 1494 1494');svg.id='motion-closeup';svg.setAttribute('style','position:fixed;inset:15px auto auto 15px;width:360px;height:360px;background:#182a20;z-index:99999;overflow:visible');svg.append(el.cloneNode(true));document.body.append(svg);});
      const close=page.locator('#motion-closeup');
      for(const [label,time] of [['open',0],['folded',210]]) {
       await close.evaluate((el,time)=>el.getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=time;}),time);
       await close.screenshot({path:`${out}/wings-${label}.png`});
      }
      await close.evaluate(el=>el.remove());
     }
    }
    await page.emulateMedia({reducedMotion:'reduce'});expect(await fairy.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
    if(route==='learn') {await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await expect(page.getByRole('heading',{name:'Gary',exact:true,level:3})).toBeVisible();}
    report.push({name,route,animations:first.map(a=>a.name),moving:true,reducedMotion:'static',errors:[...errors]});expect(errors).toEqual([]);await page.emulateMedia({reducedMotion:'no-preference'});
   }
  } finally {await context.close();await browser.close();}
 }
 await fs.writeFile(`${out}/${base.includes('127.0.0.1')?'local':'public'}-check.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
