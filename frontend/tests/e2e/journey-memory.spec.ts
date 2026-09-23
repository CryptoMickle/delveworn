import { test, expect, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, restoreSave, type Save } from "../../app/living-dungeon/journey/engine";
import { compactSave } from "../../app/living-dungeon/journey/save-archive";
import { claimedGift, rememberedRescue } from "../fixtures/journey-memory";
import { effect as e, proposal as p } from "../fixtures/journey";
import { openPanel, compose } from "./journey-navigation";

async function setup(page: Page, save: Save) {
  await page.addInitScript(({key,main,save})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
    localStorage.setItem(main,"untouched-main-expedition");
  },{key:GUIDE_SAVE_KEY,main:SAVE_KEY,save:compactSave(save)});
  await page.goto("/living-dungeon/learn");
  await expect(page.getByRole("group",{name:/^Room floor/})).toBeVisible();
}
const saved=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),GUIDE_SAVE_KEY) as Promise<Save>;

test("the journal retains the rescue after many moves and a preference correction, then recalls it after reload",async({page},info)=>{
  const save=rememberedRescue();await setup(page,save);const initial=await saved(page);
  await openPanel(page,"journal");const memory=page.getByRole("region",{name:"Journey memories"});
  await memory.getByText("Important events",{exact:true}).click();
  await expect(memory).toContainText(/You freed Milo Wrongturn using.*key/i);
  await expect(memory).toContainText(/Promise to Gary kept/);
  await page.getByLabel("A preference or correction").fill("Prefer tools to borrowing next time.");
  await page.getByRole("button",{name:"Remember this · no turn",exact:true}).click();
  expect(restoreSave(await saved(page))!.turn).toBe(restoreSave(initial)!.turn);
  await expect(memory).toContainText(/You freed Milo Wrongturn using.*key/i);
  await page.reload();await openPanel(page,"journal");
  await memory.getByText("Important events",{exact:true}).click();
  await expect(memory).toContainText(/You freed Milo Wrongturn using.*key/i);
  await memory.getByText(/You freed Milo Wrongturn using/).scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath("lasting-events.png"),fullPage:true});
  let sent=0;
  await page.route("**/api/living-dungeon/journey",route=>{
    sent++;const b=route.request().postDataJSON();
    return route.fulfill({json:{source:"ai",proposal:p([e({kind:"reflect",target:"player",text:"We borrowed Gary's key, freed Milo with it, then returned the key."})]),revision:restoreSave(b.save)!.turn,runId:b.save.runId,requestId:b.requestId}});
  });
  await compose(page,"Tilly, how did we free Milo?");
  await expect(page.getByText(/We borrowed Gary's key, freed Milo with it/).first()).toBeVisible();
  expect(sent).toBe(1);expect(restoreSave(await saved(page))!.turn).toBe(restoreSave(initial)!.turn);
  expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("untouched-main-expedition");
});

test("an unsupported old claim appears under words, never under important events",async({page},info)=>{
  await setup(page,claimedGift());const before=JSON.stringify(await saved(page));
  await openPanel(page,"journal");const memory=page.getByRole("region",{name:"Journey memories"});
  await memory.getByText("Important events",{exact:true}).click();await expect(memory).toContainText("No major events yet.");
  await memory.getByText("Words and advice",{exact:true}).click();
  await expect(memory).toContainText("Milo said");await expect(memory).toContainText("Gary remembers lending you his key.");
  const detail=memory.locator("details").filter({has:page.getByText("Important events",{exact:true})});
  await expect(detail).not.toContainText("lending");
  expect(JSON.stringify(await saved(page))).toBe(before);expect(restoreSave(await saved(page))!.things.find(t=>t.id==="key")!.place).toBe("gary");
  await memory.getByText(/Gary remembers lending you his key/).scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath("words-are-not-events.png"),fullPage:true});
});
