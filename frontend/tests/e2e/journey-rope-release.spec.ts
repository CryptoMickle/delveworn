import {test,expect} from "@playwright/test";
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave} from "../../app/living-dungeon/journey/engine";
import {handleJourney,journeyAiInternals} from "../../app/living-dungeon/journey/ai.server";
import {ropeBoundSave,freePerson} from "../fixtures/rope-release";
import {effect as e,proposal as p} from "../fixtures/journey";
import {compose,finishAction,openPanel,closePanel} from "./journey-navigation";

test("untie Milo, remember how, then reuse his actual rope without a key",async({page},info)=>{
  test.setTimeout(120_000);
  const save=ropeBoundSave();let requests=0,providerCalls=0;
  journeyAiInternals.clearCache();
  await page.addInitScript(({key,main,raw})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    if(!localStorage.getItem(main))localStorage.setItem(main,"protected-production-journey");
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
  },{key:GUIDE_SAVE_KEY,main:SAVE_KEY,raw:JSON.stringify(save)});
  await page.route("**/api/living-dungeon/journey",async route=>{
    requests++;
    const body=route.request().postDataJSON();
    const action=requests===1?freePerson():p([e({kind:"connect",target:"bell",materials:["rope"]})]);
    const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify(body)});
    const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:async()=>{
      providerCalls++;return Response.json({status:"completed",output_text:JSON.stringify(action)});
    }});
    await route.fulfill({status:response.status,contentType:"application/json",body:await response.text()});
  });
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  const current=async()=>restoreSave(JSON.parse((await raw())!))!;
  await page.goto("/living-dungeon/learn");
  const room=page.getByRole("group",{name:/^Room floor/});
  await expect(room.locator('[data-character="milo"] [data-restraint-art="rope"]')).toBeVisible();
  const before=await current();
  await compose(page,"Untie Milo and keep the rope.");await finishAction(page);await closePanel(page);
  await expect(room.locator('[data-character="milo"] [data-restraint-art]')).toHaveCount(0);
  const after=await current();expect(after.turn).toBe(before.turn+1);
  expect(after.things.find(t=>t.id==="key")!.place).toBe("gary");
  expect(after.things.find(t=>t.id==="rope")!.place).toBe("player");
  expect(providerCalls).toBe(1);
  await openPanel(page,"journal");
  const memory=page.getByRole("region",{name:"Journey memories"});
  await memory.getByText("Important events",{exact:true}).click();
  await expect(memory).toContainText("You freed Milo Wrongturn by untying Coil of rope.");
  const important=memory.locator("details").filter({has:page.locator("summary",{hasText:"Important events"})});
  await important.getByText(/You freed Milo Wrongturn by untying Coil of rope\./).scrollIntoViewIfNeeded({timeout:10_000});
  await page.screenshot({path:info.outputPath("actual-rope-rescue-memory.png")});
  const saved=await raw();await page.reload();await expect(room).toBeVisible();expect(await raw()).toBe(saved);
  await compose(page,"Tie that same rope to the bell. Leave it silent.");await finishAction(page);await closePanel(page);
  const reused=await current();
  expect(reused.living!.links).toContainEqual({material:"rope",target:"bell",kind:"tether"});
  expect(reused.things.filter(t=>t.id==="rope")).toHaveLength(1);
  expect(reused.things.find(t=>t.id==="key")!.place).toBe("gary");
  await expect(room.getByRole("button",{name:"Inspect Coil of rope",exact:true})).toBeVisible();
  await room.evaluate(async room=>{
    const background=getComputedStyle(room).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const sources=[background,...Array.from(room.querySelectorAll<SVGImageElement>("image"),i=>i.href.baseVal)].filter((s):s is string=>!!s);
    await Promise.all([...new Set(sources)].map(async src=>{const i=new Image();i.src=src;await i.decode();}));
  });
  await room.screenshot({path:info.outputPath("freed-milo-rope-reused.png")});
  expect(providerCalls).toBe(2);expect(requests).toBe(2);
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("protected-production-journey");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
