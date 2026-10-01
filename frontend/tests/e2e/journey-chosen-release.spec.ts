import {test,expect} from "@playwright/test";
import {GUIDE_SAVE_KEY,SAVE_KEY,restoreSave} from "../../app/living-dungeon/journey/engine";
import {chosenReleaseSave,releaseWith} from "../fixtures/chosen-release";
import {compose,finishAction,openPanel,closePanel} from "./journey-navigation";

for(const method of ["lever","key"] as const)test(`Milo is released with the selected ${method}, remembered and restored`,async({page},info)=>{
  test.setTimeout(120_000);
  const save=chosenReleaseSave(),before=restoreSave(save)!;
  const lever=before.things.find(t=>t.name==="Crooked lever")!;
  const action=releaseWith(method==="key"?"key":lever.id);
  await page.addInitScript(({key,main,raw})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    if(!localStorage.getItem(main))localStorage.setItem(main,"protected-production-journey");
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
  },{key:GUIDE_SAVE_KEY,main:SAVE_KEY,raw:JSON.stringify(save)});
  await page.route("**/api/living-dungeon/journey",route=>{
    const body=route.request().postDataJSON(),world=restoreSave(body.save)!;
    return route.fulfill({json:{source:"ai",proposal:action,message:"",runId:world.runId,revision:world.turn,requestId:body.requestId}});
  });
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  await page.goto("/living-dungeon/learn");
  const room=page.getByRole("group",{name:/^Room floor/});
  await expect(room.locator('[data-character="milo"] [data-restraint-art="locked-chain"]')).toBeVisible();
  await compose(page,action.understanding);await finishAction(page);await closePanel(page);
  await expect(room.locator('[data-character="milo"] [data-restraint-art]')).toHaveCount(0);
  const after=restoreSave(JSON.parse((await raw())!))!;
  expect(after.turn).toBe(before.turn+1);
  expect(after.things.find(t=>t.id==="key")!.place).toBe("player");
  expect(after.things.find(t=>t.id===lever.id)!.place).toBe(method==="key"?"table":"player");
  await room.evaluate(async room=>{
    const background=getComputedStyle(room).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const sources=[background,...Array.from(room.querySelectorAll<SVGImageElement>("image"),i=>i.href.baseVal)].filter((s):s is string=>!!s);
    await Promise.all([...new Set(sources)].map(async src=>{const i=new Image();i.src=src;await i.decode();}));
  });
  await room.screenshot({path:info.outputPath(`released-with-${method}.png`)});
  await openPanel(page,"journal");
  const memory=page.getByRole("region",{name:"Journey memories"});
  await memory.getByText("Important events",{exact:true}).click();
  const text=method==="key"?"You freed Milo Wrongturn by unlocking his shackle with Iron key.":"You freed Milo Wrongturn by forcing his chain open with Crooked lever.";
  const important=memory.locator("details").filter({has:page.locator("summary",{hasText:"Important events"})});
  await expect(important).toContainText(text);
  await important.getByText(text).scrollIntoViewIfNeeded({timeout:10_000});
  await page.screenshot({path:info.outputPath(`chosen-${method}-memory.png`)});
  const saved=await raw();await page.reload();await expect(room).toBeVisible();expect(await raw()).toBe(saved);
  await expect(room.locator('[data-character="milo"] [data-restraint-art]')).toHaveCount(0);
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("protected-production-journey");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
