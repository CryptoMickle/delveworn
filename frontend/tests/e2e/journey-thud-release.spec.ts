import {test,expect,type Page} from '@playwright/test';
import {handleJourney,journeyAiInternals} from '../../app/living-dungeon/journey/ai.server';
import {DEEPER_SAVE_KEY,SAVE_KEY,restoreSave,continueDeeperSave,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {EXPEDITION_SAVE_KEY} from '../../app/living-dungeon/journey/save-keys';
import {INTRODUCTION_KEY} from '../../app/living-dungeon/journey/introduction';
import {itemOwner} from '../../app/living-dungeon/journey/item-agreements';
import {expandedSave,expandedStep} from '../fixtures/expanded-journey';
import {effect as e,proposal as p,open} from '../fixtures/journey';
import {compose,finishAction,closePanel} from './journey-navigation';

function pensSave(): Save {
  let save=continueDeeperSave(expandedSave('echo',false));
  save=expandedStep(save,open('echo-door'));
  return expandedStep(save,travelProposal(restoreSave(save)!,7));
}
const read=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),DEEPER_SAVE_KEY))!))!;
async function setup(page:Page,tool:string) {
  const save=pensSave(),before=restoreSave(save)!;
  await page.addInitScript(({save,key,main,expanded,intro})=>{
    if (!sessionStorage.getItem('thud-release-fixture')) {
      localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(main,'original-preserved');localStorage.setItem(expanded,'expanded-preserved');
      localStorage.setItem(intro,'seen');localStorage.setItem('delveworn-room-view-v1','page');
      sessionStorage.setItem('thud-release-fixture','seeded');
    }
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;
  },{save,key:DEEPER_SAVE_KEY,main:SAVE_KEY,expanded:EXPEDITION_SAVE_KEY,intro:INTRODUCTION_KEY});
  await page.route('**/api/living-dungeon/speak',route=>route.abort('blockedbyclient'));
  await page.route('**/api/living-dungeon/transcribe',route=>route.abort('blockedbyclient'));
  let requests=0,providers=0;
  journeyAiInternals.clearCache();
  await page.route('**/api/living-dungeon/journey',async route=>{
    requests++;const body=route.request().postDataJSON();
    const response=await handleJourney(new Request(route.request().url(),{method:'POST',headers:{origin:new URL(route.request().url()).origin,'content-type':'application/json'},body:JSON.stringify(body)}),{
      env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test-only'},authorize:async()=> 'allowed',fetchImpl:async()=>{
        providers++;
        return Response.json({status:'completed',output_text:JSON.stringify(p([e({kind:'unshackle',target:'thud',materials:[tool]})],{
          risk:'bold',understanding:tool==='key'?'Try Milo’s Iron key on Thud’s clasp.':'Use the loose iron bar to force open Thud’s iron clasp.',
          assumption:'Use the named tool on the actual restraint.',reason:'The chosen tool and the clasp determine whether the attempt is possible.',
        }))});
      },
    });
    await route.fulfill({status:response.status,json:await response.json()});
  });
  await page.goto('/living-dungeon/deeper');
  await expect(page.getByRole('button',{name:'Inspect Thud',exact:true})).toBeVisible();
  return {before,calls:()=>({requests,providers})};
}
async function unchangedOtherSaves(page:Page) {
  expect(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEY)).toBe('original-preserved');
  expect(await page.evaluate(k=>localStorage.getItem(k),EXPEDITION_SAVE_KEY)).toBe('expanded-preserved');
}

test('Thud’s actual clasp opens with the chosen loose bar and stays open after reload',async({page},info)=>{
  const trace=await setup(page,'pens-bar');
  await page.getByRole('button',{name:'Inspect Thud',exact:true}).click();
  await expect(page.getByText(/Milo’s Iron key does not fit/).first()).toBeVisible();
  await closePanel(page);
  await compose(page,'Use the loose iron bar to force open Thud’s iron clasp.');
  await finishAction(page);
  const after=await read(page),thud=after.things.find(t=>t.id==='thud')!;
  expect(thud.tags).not.toContain('bound');expect(thud.tags).not.toContain('friendly');
  expect(after.things.find(t=>t.id==='pens-bar')!.place).toBe('player');
  expect(after.things.find(t=>t.id==='pens-harness')!.place).toBe('thud');expect(itemOwner(after,'pens-harness')).toBe('thud');
  expect(after.thudHome).toBeFalsy();expect(after.room).toBe(7);expect(after.turn).toBe(trace.before.turn+1);
  await expect(page.getByLabel('Room outcome',{exact:true})).toContainText(/Thud.*free/);
  expect(trace.calls()).toEqual({requests:1,providers:1});
  await page.screenshot({path:info.outputPath('thud-free.png'),fullPage:false});
  const raw=await page.evaluate(key=>localStorage.getItem(key),DEEPER_SAVE_KEY);
  await page.reload();await expect(page.getByRole('button',{name:'Inspect Thud',exact:true})).toBeVisible();
  expect(await page.evaluate(key=>localStorage.getItem(key),DEEPER_SAVE_KEY)).toBe(raw);
  expect((await read(page)).things.find(t=>t.id==='thud')!.tags).not.toContain('bound');
  await unchangedOtherSaves(page);
});

test('Milo’s key cannot silently become a pry bar or free Thud',async({page},info)=>{
  const trace=await setup(page,'key');
  const raw=await page.evaluate(key=>localStorage.getItem(key),DEEPER_SAVE_KEY);
  await compose(page,'Open Thud’s clasp with Milo’s Iron key.');
  await expect(page.getByRole('heading',{name:'One thing to work out.'})).toBeVisible();
  await expect(page.getByRole('region',{name:'Clarify your idea'})).toContainText(/key.*(?:fit|clasp)/i);
  expect((await read(page)).things.find(t=>t.id==='thud')!.tags).toContain('bound');
  expect((await read(page)).turn).toBe(trace.before.turn);
  expect(await page.evaluate(key=>localStorage.getItem(key),DEEPER_SAVE_KEY)).toBe(raw);
  expect(trace.calls()).toEqual({requests:1,providers:2});
  await page.screenshot({path:info.outputPath('wrong-key-preserved.png'),fullPage:false});
  await unchangedOtherSaves(page);
});
