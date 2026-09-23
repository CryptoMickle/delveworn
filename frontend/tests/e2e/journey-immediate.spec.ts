import {test,expect,type Page} from "@playwright/test";
import {GUIDE_SAVE_KEY,restoreSave,type Proposal} from "../../app/living-dungeon/journey/engine";
import {proposal,effect,loan,wait} from "../fixtures/journey";
import {compose,openPanel,actionStarted,finishAction} from "./journey-navigation";

const saved=(p:Page)=>p.evaluate(k=>localStorage.getItem(k),GUIDE_SAVE_KEY);
const turn=async(p:Page)=>{const raw=await saved(p);return raw?restoreSave(JSON.parse(raw))!.turn:0;};
const answer=(body:{save:unknown;requestId:string},p:Proposal)=>{
  const w=restoreSave(body.save)!;return {source:"ai",proposal:p,revision:w.turn,runId:w.runId,requestId:body.requestId};
};

test("sending an action attempts it immediately once, including a risky failure",async({page},info)=>{
  await page.addInitScript(()=>{crypto.getRandomValues=((a:Uint32Array)=>{a.fill(4294967295);return a;}) as typeof crypto.getRandomValues;});
  let calls=0;
  await page.route("**/api/living-dungeon/journey",route=>{calls++;return route.fulfill({json:answer(route.request().postDataJSON(),loan)});});
  await page.goto("/living-dungeon/learn");await compose(page,"Ask Gary to lend me his key. I promise to return it and not start fires.");
  await actionStarted(page);
  await expect(page.getByRole("button",{name:"Try it · 1 turn",exact:true})).toHaveCount(0);
  expect(calls).toBe(1);expect(await turn(page)).toBe(1);
  const w=restoreSave(JSON.parse((await saved(page))!))!;
  expect(w.things.find(t=>t.id==="key")!.place).toBe("gary");expect(w.agreements).toHaveLength(0);
  await expect(page.getByLabel("The room as it is now")).toContainText("Turn 1");
  await page.screenshot({path:info.outputPath("direct-attempt.png")});
  await finishAction(page);await page.getByRole("button",{name:"Replay room action",exact:true}).click();
  expect(await turn(page)).toBe(1);expect(calls).toBe(1);
  await page.reload();await expect.poll(()=>turn(page)).toBe(1);
});

test("clarifications and invalid ready replies leave the room unchanged until a valid action is sent",async({page})=>{
  const replies=[proposal([],{status:"clarify",reason:"Which object should I use?"}),proposal([effect({kind:"move",target:"milo",place:"entry"})]),wait];
  await page.route("**/api/living-dungeon/journey",route=>route.fulfill({json:answer(route.request().postDataJSON(),replies.shift()!)}));
  await page.goto("/living-dungeon/learn");await compose(page,"Use that thing to help Milo.");
  await expect(page.getByRole("heading",{name:"One thing to work out.",exact:true})).toBeVisible();
  expect(await saved(page)).toBeNull();await expect(page.getByLabel("Room playback")).toHaveCount(0);
  await page.getByRole("button",{name:"Change my approach",exact:true}).click();await compose(page,"Move the bound Milo to the entrance.");
  await expect(page.getByText("Milo Wrongturn must be freed before moving.",{exact:true})).toBeVisible();expect(await saved(page)).toBeNull();
  await page.getByRole("button",{name:"Change my approach",exact:true}).click();await compose(page,"Wait and watch.");
  await actionStarted(page);expect(await turn(page)).toBe(1);
});

for(const stop of ["cancel","other-tab","stale-reply"] as const) test(`${stop} prevents a pending interpretation from spending a turn`,async({page})=>{
  let release!:()=>void;
  await page.route("**/api/living-dungeon/journey",async route=>{
    const body=route.request().postDataJSON();await new Promise<void>(r=>release=r);
    const reply=answer(body,wait);if(stop==="stale-reply")reply.requestId="another-request";
    await route.fulfill({json:reply}).catch(()=>{});
  });
  await page.goto("/living-dungeon/learn");await compose(page,"Wait while I watch Gary.");
  await expect.poll(()=>Boolean(release)).toBe(true);
  if(stop==="cancel")await page.getByRole("button",{name:"Stop waiting",exact:true}).click();
  if(stop==="other-tab")await page.evaluate(k=>{
    localStorage.setItem(k,"another-tab-state");window.dispatchEvent(new StorageEvent("storage",{key:k,newValue:"another-tab-state"}));
  },GUIDE_SAVE_KEY);
  release();
  await expect(page.getByRole("button",{name:"Stop waiting",exact:true})).toHaveCount(0);
  if(stop==="stale-reply")await expect(page.getByText(/could not finish considering/)).toBeVisible();
  expect(await saved(page)).toBe(stop==="other-tab"?"another-tab-state":null);
  await expect(page.getByLabel("Room playback")).toHaveCount(0);
});

test("sending twice while waiting still commits once and a failed request spends no turn",async({page})=>{
  let release!:()=>void,calls=0;
  await page.route("**/api/living-dungeon/journey",async route=>{
    calls++;const body=route.request().postDataJSON();await new Promise<void>(r=>release=r);
    await route.fulfill({json:answer(body,wait)});
  });
  await page.goto("/living-dungeon/learn");await openPanel(page,"rook");
  await page.getByLabel("Describe your action and what you hope it will do.").fill("Wait and watch.");
  await page.getByRole("button",{name:"Try this",exact:true}).evaluate(el=>{(el as HTMLButtonElement).click();(el as HTMLButtonElement).click();});
  await expect.poll(()=>calls).toBe(1);release();await finishAction(page);expect(await turn(page)).toBe(1);
  await page.unroute("**/api/living-dungeon/journey");
  await page.route("**/api/living-dungeon/journey",route=>route.fulfill({status:503,json:{message:"Unavailable"}}));
  await compose(page,"Wait a little longer.");await expect(page.getByText(/could not finish considering/)).toBeVisible();
  expect(await turn(page)).toBe(1);
});
