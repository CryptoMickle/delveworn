import { webkit, devices } from '/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/node_modules/playwright/index.mjs';
import { campaignSceneSave } from '/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/tests/fixtures/campaign.ts';
import { CAMPAIGN_SAVE_KEY } from '/Users/mikkelraaholt/.codex/.chatgpt-projects/g-p-6a85f47104bc8191b60556c0ba4ca086/delveworn/frontend/app/living-dungeon/journey/save-keys.ts';
import { writeFile } from 'node:fs/promises';
async function main(){
 const save=campaignSceneSave('thud-home');
 const browser=await webkit.launch({headless:true});
 try{
 const context=await browser.newContext({...devices['iPhone SE'],reducedMotion:'reduce'});
 const page=await context.newPage();const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({save,key})=>localStorage.setItem(key,JSON.stringify(save)),{save,key:CAMPAIGN_SAVE_KEY});
 await page.route('**/api/living-dungeon/**',route=>route.abort());
 await page.goto('http://127.0.0.1:3105/living-dungeon/campaign');
 const room=page.getByLabel('The room as it is now');await room.waitFor({state:'visible'});
 const conditions=page.getByLabel('Room conditions');const snapshots:any[]=[];
 const record=async(name:string)=>{
 const data=await conditions.evaluate(el=>{const r=el.getBoundingClientRect();const points=[r.top+2,(r.top+r.bottom)/2,r.bottom-2].map(y=>({y,visible:y>=0&&y<innerHeight,top:document.elementFromPoint(Math.max(1,r.left+10),Math.max(0,Math.min(innerHeight-1,y)))?.outerHTML.slice(0,220),own:el.contains(document.elementFromPoint(Math.max(1,r.left+10),Math.max(0,Math.min(innerHeight-1,y))))}));return{text:el.textContent,top:r.top,bottom:r.bottom,height:r.height,innerHeight,scrollY,maxScroll:document.documentElement.scrollHeight-innerHeight,points};});
 snapshots.push({name,...data});await page.screenshot({path:`/tmp/campaign-mobile-${name}.png`});
 };
 await record('initial');
 await room.scrollIntoViewIfNeeded();await record('room-scrolled');
 await conditions.scrollIntoViewIfNeeded();await record('goal-scrolled');
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await record('bottom');
 await page.getByRole('button',{name:'Leave via emergency route',exact:true}).scrollIntoViewIfNeeded();await record('exit-scrolled');
 const output={runtime:'local current working tree after 2474fcb',synthetic:'thud-home campaign fixture, iPhone SE WebKit, APIs blocked',errors,snapshots};
 await writeFile('/tmp/campaign-mobile-overlap.json',JSON.stringify(output,null,2));console.log(JSON.stringify(output,null,2));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
