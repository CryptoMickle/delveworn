import {test,expect,type Page} from "@playwright/test";
import {restoreSave,newLivingSave,GUIDE_SAVE_KEY,SAVE_KEY,type Save} from "../../app/living-dungeon/journey/engine";
import {effect as e,proposal as p,loan} from "../fixtures/journey";
import {compose,finishAction,closePanel} from "./journey-navigation";

async function photograph(page:Page,path:string) {
  await page.getByRole("group",{name:/^Room floor/}).evaluate(async room=>{
    const background=getComputedStyle(room).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const sources=[background,...Array.from(room.querySelectorAll<SVGImageElement>("image"),i=>i.href.baseVal),...Array.from(document.images,i=>i.currentSrc||i.src)].filter((s):s is string=>!!s);
    await Promise.all([...new Set(sources)].map(async src=>{const i=new Image();i.src=src;await i.decode();}));
  });
  await page.getByRole("group",{name:/^Room floor/}).screenshot({path});
}

test("Milo visibly has a locked chain, the key releases it, and later rope stays rope",async({page},info)=>{
  test.setTimeout(180_000);
  const save=newLivingSave(),plans=[
    loan,
    p([e({kind:"tag",target:"milo",tag:"bound",enabled:false}),e({kind:"move",target:"key",place:"gary"})]),
    p([e({kind:"tag",target:"milo",tag:"bound",enabled:true,materials:["rope"]})],{risk:"uncertain"}),
    p([e({kind:"detach",target:"rope"})])
  ];
  let requests=0;
  await page.addInitScript(({key,value,other})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,value);
    if(!localStorage.getItem(other))localStorage.setItem(other,"protected-expedition");
    crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;})as typeof crypto.getRandomValues;
  },{key:GUIDE_SAVE_KEY,value:JSON.stringify(save),other:SAVE_KEY});
  await page.route("**/api/living-dungeon/journey",route=>{
    const b=route.request().postDataJSON(),w=restoreSave(b.save)!;
    return route.fulfill({json:{source:"ai",proposal:plans[requests++],runId:w.runId,revision:w.turn,requestId:b.requestId}});
  });
  const raw=()=>page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY);
  const room=page.getByRole("group",{name:/^Room floor/});
  const chain=room.locator('[data-character="milo"] [data-restraint-art="locked-chain"]');
  const rope=room.locator('[data-character="milo"] [data-restraint-art="rope"]');
  await page.goto("/living-dungeon/learn");
  await expect(chain).toBeVisible();
  await expect(page.getByText("Chained · locked",{exact:true})).toBeVisible();
  await photograph(page,info.outputPath("milo-locked-chain.png"));
  await page.getByRole("button",{name:"Inspect Milo Wrongturn",exact:true}).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/An iron chain and a locked shackle keep him captive/)).toBeVisible();
  await page.getByRole("button",{name:"Free Milo",exact:true}).click();
  await expect(page.getByLabel("Describe your action and what you hope it will do.")).toHaveValue(/Unlock Milo’s chain with the Iron key/);
  expect(requests).toBe(0);
  expect(await raw()).toBe(JSON.stringify(save));
  for(const text of ["Ask Gary to lend me the key. No fires; I will return it.","Unlock Milo's shackle and return Gary's key."]){await compose(page,text);await finishAction(page);}
  await closePanel(page);
  await expect(chain).toHaveCount(0);
  await expect(rope).toHaveCount(0);
  const freed=await raw();
  await page.reload();await expect(room).toBeVisible();expect(await raw()).toBe(freed);
  await expect(chain).toHaveCount(0);
  await photograph(page,info.outputPath("milo-freed.png"));
  await compose(page,"Tie the rope around Milo as a quick demonstration.");await finishAction(page);await closePanel(page);
  await expect(rope).toBeVisible();await expect(chain).toHaveCount(0);
  await compose(page,"Untie Milo and keep the rope.");await finishAction(page);await closePanel(page);
  await expect(rope).toHaveCount(0);
  const w=restoreSave(JSON.parse((await raw())!)as Save)!;
  expect(w.things.find(t=>t.id==="key")!.place).toBe("gary");
  expect(w.things.find(t=>t.id==="rope")!.place).toBe("player");
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("protected-expedition");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
