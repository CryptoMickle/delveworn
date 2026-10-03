import {test,expect,type Page} from "@playwright/test";
import {newLivingSave,restoreSave} from "../../app/living-dungeon/journey/engine";
import {newExpandedSave} from "../../app/living-dungeon/journey/side-trip";
import {SAVE_KEY,GUIDE_SAVE_KEY,SIDE_SAVE_KEY,EXPEDITION_SAVE_KEY} from "../../app/living-dungeon/journey/save-keys";
import {endingSave,type EndingPath} from "../fixtures/ending";
import {openPanel,finishAction,travelTo,onPhone,closePanel} from "./journey-navigation";
const keys={main:SAVE_KEY,expanded:EXPEDITION_SAVE_KEY,practice:GUIDE_SAVE_KEY,side:SIDE_SAVE_KEY};
async function seed(page:Page,values:Record<string,string>){await page.addInitScript(({values})=>{if(!sessionStorage.getItem("ending-seeded")){for(const [key,value] of Object.entries(values))localStorage.setItem(key,value);sessionStorage.setItem("ending-seeded","yes");}},{values});}
async function home(page:Page){await page.goto("/");await page.getByRole("button",{name:"The Living Dungeon · Experimental",exact:true}).click();}
const storage=(page:Page)=>page.evaluate(keys=>Object.fromEntries(Object.values(keys).map(k=>[k,localStorage.getItem(k)])),keys);
for(const slot of ["new","earlier","expanded","both"] as const)test(`home opens the ${slot} journey entry and preserves every slot`,async({page},info)=>{
 const values:Record<string,string>={[keys.practice]:"practice-protected",[keys.side]:"side-protected"};
 if(slot==="earlier"||slot==="both")values[keys.main]=JSON.stringify(newLivingSave());
 if(slot==="expanded"||slot==="both")values[keys.expanded]=JSON.stringify(newExpandedSave());
 await seed(page,values);await home(page);
 const label=slot==="new"?"Start your journey":slot==="earlier"?"Open saved four-room journey":"Open saved alcove journey";
 await expect(page.getByRole("button",{name:label,exact:true})).toBeVisible();const before=await storage(page);
 if(slot==="both")await expect(page.getByRole("link",{name:"Continue earlier journey →",exact:true})).toHaveAttribute("href","/living-dungeon");
 if(slot==="new"||slot==="both"){await page.getByRole("button",{name:label,exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath(`entry-${slot}.png`),fullPage:true});}
 await page.getByRole("button",{name:label,exact:true}).click();
 if(slot==="new"){await expect(page).toHaveURL(/\/living-dungeon\/journeys$/);expect(await storage(page)).toEqual(before);await page.getByRole("link",{name:"Start your journey",exact:true}).click();}
 await expect(page).toHaveURL(slot==="earlier"?/\/living-dungeon$/:slot==="new"?/\/living-dungeon\/heart$/:/\/living-dungeon\/adventure$/);
 await expect(page.getByLabel("The room as it is now")).toBeVisible();expect(await storage(page)).toEqual(before);
});
test("entry updates for another tab and preserves an unreadable saved journey",async({page})=>{
 await home(page);await expect(page.getByRole("button",{name:"Start your journey",exact:true})).toBeVisible();
 await page.evaluate(k=>{localStorage.setItem(k,"cannot-parse-this-save");window.dispatchEvent(new StorageEvent("storage",{key:k}));},SAVE_KEY);
 await page.getByRole("button",{name:"Open saved four-room journey",exact:true}).click();await expect(page).toHaveURL(/\/living-dungeon$/);
 await expect(page.getByText(/saved data could not be read/).first()).toBeVisible();expect((await storage(page))[SAVE_KEY]).toBe("cannot-parse-this-save");
});
test("blocked storage offers a choice instead of silently starting over",async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(window,"localStorage",{get(){throw new Error("storage unavailable");}});});
 await home(page);await page.getByRole("button",{name:"Open your journeys",exact:true}).click();await expect(page).toHaveURL(/\/living-dungeon\/journeys$/);
 await expect(page.getByRole("status")).toContainText("Saved journeys could not be checked");
});
for(const path of ["social","creative","combat"] as EndingPath[])test(`${path} route reaches its own ending and full journal`,async({page},info)=>{
 test.setTimeout(180_000);const completed=endingSave(path);const save={...completed,entries:completed.entries.slice(0,-1)};
 const protectedValues={[keys.main]:"untouched-earlier",[keys.practice]:"untouched-practice",[keys.side]:"untouched-side"};
 await seed(page,{...protectedValues,[keys.expanded]:JSON.stringify(save)});await page.goto("/living-dungeon/adventure");await expect(page.getByLabel("The room as it is now")).toBeVisible();
 await travelTo(page,"Leave for the surface");await finishAction(page);await openPanel(page,"rook");
 const ending=page.getByRole("region",{name:"How your journey ended",exact:true});await expect(ending).toBeVisible();await expect(ending).toContainText("using Iron key");
 if(path==="creative"){await expect(ending).toContainText("built Alcove screen");await expect(ending).toContainText("Echo received reports of construction");await ending.locator("summary").filter({hasText:"The optional detour"}).click();await expect(ending.getByText("Spare fabric: Used or transformed.",{exact:true})).toBeVisible();}
 if(path==="social"){await expect(ending).toContainText("2 promises kept");await expect(ending).toContainText("without visiting the Supply Alcove");}
 if(path==="combat"){await expect(ending).toContainText("Gary was defeated");await ending.locator("summary").filter({hasText:"The way you made"}).click();await expect(ending.getByText("Echo was disarmed.",{exact:true})).toBeVisible();}
 await page.screenshot({path:info.outputPath(`ending-${path}.png`),fullPage:!onPhone(page)});
 const snapshot=await storage(page);for(const [key,value] of Object.entries(protectedValues))expect(snapshot[key]).toBe(value);expect(restoreSave(JSON.parse(snapshot[keys.expanded]!))!.won).toBe(true);
 await ending.getByRole("button",{name:"Open your full journal",exact:true}).click();const journal=page.getByRole("region",{name:"Your journey record",exact:true});await expect(journal).toBeVisible();
 await expect(journal.locator("summary").filter({hasText:/Full journey ·/})).toBeFocused();
 await expect(journal).toContainText("Every recorded change and failed attempt");
 const more=journal.getByRole("button",{name:/Show next .* outcomes/});while(await more.isVisible())await more.click();await expect(journal).toContainText("You and Milo escaped together.");
 await page.reload();await expect(page.getByLabel("The room as it is now")).toBeVisible();await openPanel(page,"rook");await expect(ending).toBeVisible();expect(await storage(page)).toEqual(snapshot);
});
test("ending remains usable at 320px, larger text and short landscape",async({page},info)=>{
 test.setTimeout(120_000);await seed(page,{[keys.expanded]:JSON.stringify(endingSave("creative"))});await page.goto("/living-dungeon/adventure");await expect(page.getByLabel("The room as it is now")).toBeVisible();
 for(const size of [{width:320,height:700},{width:812,height:375}]){
  await page.setViewportSize(size);await page.addStyleTag({content:"html{font-size:200%!important}"});await openPanel(page,"rook");await expect(page.getByRole("dialog")).toHaveAccessibleName("Your ending");
  const ending=page.getByRole("region",{name:"How your journey ended",exact:true});await ending.getByRole("button",{name:"Open your full journal"}).scrollIntoViewIfNeeded();
  expect(await page.getByRole("dialog").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);await page.screenshot({path:info.outputPath(`ending-${size.width}-large-text.png`)});
  await ending.getByRole("button",{name:"Open your full journal"}).click();await expect(page.getByRole("dialog")).toHaveAccessibleName("Your journal");await closePanel(page);
 }
});
