const { chromium, webkit, devices, expect } = require('../../../frontend/node_modules/@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
(async()=>{
 const report=[];
 for(const [name,engine,device] of [['desktop',chromium,{viewport:{width:1365,height:900}}],['iphone',webkit,devices['iPhone 13']]]){
  const browser=await engine.launch();const context=await browser.newContext(device);const page=await context.newPage();const errors=[];let aiRequests=0;
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api/living-dungeon/journey'))aiRequests++;});
  try{
   await page.goto('https://delveworn.app/living-dungeon/learn');
   const floor=page.getByRole('group',{name:/^Room floor\./});await expect(floor).toBeVisible();await page.waitForLoadState('networkidle');await floor.scrollIntoViewIfNeeded();
   const box=await floor.boundingBox();const x=box.x+box.width*.74,y=box.y+box.height*.85;
   if(name==='iphone')await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
   await expect(page.getByText('You moved. Walking is free; actions still take a turn.',{exact:true})).toBeVisible();
   await expect(page.getByText('Turn 0 · Suspicion 0/5',{exact:true})).toBeVisible();
   const key='delveworn:journey-tutorial:v1';const raw=await page.evaluate(key=>localStorage.getItem(key),key);const saved=JSON.parse(raw);
   expect(saved.version).toBe(2);expect(saved.entries).toHaveLength(1);expect(saved.entries[0].walk.left).toBeCloseTo(74,0);
   expect(await page.evaluate(()=>localStorage.getItem('delveworn:journey:v1'))).toBeNull();
   await page.getByLabel('The room as it is now').screenshot({path:path.join(__dirname,`public-${name}.png`),scale:'css'});
   await page.reload();await expect(floor).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(raw);
   const position=await page.getByRole('button',{name:'Inspect You',exact:true}).evaluate(el=>({left:parseFloat(el.style.left),top:parseFloat(el.style.top)}));expect(position).toEqual(saved.entries[0].walk);
   await page.getByRole('button',{name:'Inspect Gary',exact:true}).click();await expect(page.getByRole('heading',{name:'Gary',level:3,exact:true})).toBeVisible();
   expect(errors).toEqual([]);expect(aiRequests).toBe(0);
   report.push({name,point:saved.entries[0].walk,turn:0,reloadPreserved:true,mainSaveUntouched:true,aiRequests,errors});
  }finally{await context.close();await browser.close();}
 }
 await fs.writeFile(path.join(__dirname,'public-check.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
