import { test, expect, type Page } from "@playwright/test";
import { SAVE_KEY, GUIDE_SAVE_KEY, restoreSave, type Proposal } from "../../app/living-dungeon/journey/engine";
import { fixture, loan, rescue, pack, supplies, effect, proposal, open, wait } from "../fixtures/journey";
import { createRun } from "../../app/living-dungeon/mind/engine";
import { envelope, SAVE_KEY as ORIGINAL_KEY } from "../../app/living-dungeon/mind/storage";
import { compose as ask, closePanel, openPanel, travelTo, checkJournal, onPhone } from "./journey-navigation";
const act=async(page:Page)=>page.getByRole("button",{name:"Try it · 1 turn",exact:true}).click();
async function setup(page:Page,proposals:Proposal[]) {
 await page.addInitScript(()=>{crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;});let i=0;
 await page.route("**/api/living-dungeon/journey",async route=>{const b=route.request().postDataJSON();const w=restoreSave(b.save)!;await route.fulfill({contentType:"application/json",body:JSON.stringify({source:"ai",proposal:proposals[i++],message:"",revision:w.turn,runId:w.runId,requestId:b.requestId})});});
}
async function seed(page:Page,room:number) { await page.addInitScript(({key,value})=>{if(!localStorage.getItem(key))localStorage.setItem(key,value);},{key:SAVE_KEY,value:JSON.stringify(fixture(room))}); }
async function guideHeading(page: Page, name: string) {
 if(onPhone(page)){await closePanel(page);await page.getByRole("button",{name:"Help and options",exact:true}).click();}
 await expect(page.getByRole("heading",{name,exact:true})).toBeVisible();
 if(onPhone(page))await closePanel(page);
}
const currentRoom=async(page:Page,name:string)=>expect(page.getByLabel("The room as it is now").getByText(name,{exact:true})).toBeVisible();
test("a free expedition reaches Kevin, Witness and Echo with its actual possessions, and keeps original saves",async({page},info)=>{
 const original=JSON.stringify(envelope(createRun(20260922,"original-journey-test")));
 await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:ORIGINAL_KEY,value:original});
 await setup(page,[loan,rescue,pack,supplies,proposal([effect({kind:"tag",target:"conduit",tag:"open",enabled:false})]),open("archive-door"),open("echo-door")]);
 await page.goto("/living-dungeon");await expect(page.getByRole("heading",{name:"The Living Dungeon",exact:true})).toBeVisible();
 await expect(page.getByRole("img",{name:"Portrait of Milo Wrongturn"})).toHaveCount(0);
 await page.getByRole("button",{name:"Inspect Gary",exact:true}).click();await expect(page.getByRole("img",{name:"Portrait of Gary"})).toBeVisible();
 await page.screenshot({path:info.outputPath("watch-room.png"),fullPage:true});await closePanel(page);await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("watch-room-scene.png")});
 for(const text of ["Ask to borrow the key.","Free Milo and return it.","Pack the jug, bell and rope and build a screen."]){await ask(page,text);await act(page);}
 await travelTo(page,"Review journey to Kevin’s Stores");await expect(page.getByText("TRAVEL PLAN · NOTHING HAS HAPPENED",{exact:true})).toBeVisible();await currentRoom(page,"The Watch Room");await act(page);
 await currentRoom(page,"Kevin’s Stores");await page.reload();await currentRoom(page,"Kevin’s Stores");
 await openPanel(page,"things");await expect(page.getByRole("button",{name:/Cloaked screen Your satchel/})).toBeVisible();await closePanel(page);await expect(page.getByRole("button",{name:"Inspect Gary",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Inspect Quartermaster Kevin"}).click();await expect(page.getByRole("img",{name:"Portrait of Quartermaster Kevin"})).toBeVisible();await page.screenshot({path:info.outputPath("kevin.png"),fullPage:true});await closePanel(page);await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("kevin-scene.png")});
 await ask(page,"Ask Kevin for the spares.");await act(page);await travelTo(page,"Review journey to The Listening Archive");await act(page);await currentRoom(page,"The Listening Archive");
 await ask(page,"Close the conduit.");await act(page);await ask(page,"Open the archive door behind our screen.");await act(page);await travelTo(page,"Review journey to Echo’s Threshold");await act(page);
 await currentRoom(page,"Echo’s Threshold");await closePanel(page);await page.getByRole("button",{name:"Inspect Echo",exact:true}).click();await expect(page.getByRole("img",{name:"Portrait of Echo"})).toBeVisible();await page.screenshot({path:info.outputPath("echo.png"),fullPage:true});await closePanel(page);await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("echo-scene.png")});
 await ask(page,"Use our screen to reach the final gate.");await expect(page.getByText("70% chance",{exact:true})).toBeVisible();await act(page);await travelTo(page,"Review escape");await act(page);
 if(onPhone(page))await openPanel(page,"rook");
 await expect(page.getByRole("heading",{name:"You found your way.",exact:true})).toBeVisible();expect(await page.evaluate(key=>localStorage.getItem(key),ORIGINAL_KEY)).toBe(original);
 expect(restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY))!))!.won).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test("the guide follows an original idea and writes only to its separate practice",async({page},info)=>{
 const main=JSON.stringify(fixture(1));await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:SAVE_KEY,value:main});
 await setup(page,[proposal([effect({target:"milo",text:"Gary has missed lunch. I measured the exit, he measured the chain."})])]);await page.goto("/living-dungeon/learn");
 await guideHeading(page,"Start by looking around.");await page.getByRole("button",{name:"Inspect Milo Wrongturn"}).click();await guideHeading(page,"Tell Tilly what you want to try.");
 await ask(page,"Ask Milo what he noticed about Gary.");await guideHeading(page,"Read the possible consequences.");await page.screenshot({path:info.outputPath("learning.png"),fullPage:true});
 expect(await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY)).toBeNull();await openPanel(page,"rook");await act(page);await guideHeading(page,"Build on what actually happened.");
 expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe(main);expect(restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!.turn).toBe(1);
});
test("reports have visible pending and delivered outcomes, and Echo uses only delivered information",async({page},info)=>{
 await seed(page,2);await setup(page,[proposal([effect({kind:"craft",materials:["archive-boards","canvas"],name:"Archive screen",traits:["wooden","cloth","portable","barrier"],text:"A second screen.",place:"player"})]),open("archive-door"),open("echo-door")]);
 await page.goto("/living-dungeon");await ask(page,"Build another screen from the boards and canvas.");await act(page);
 await checkJournal(page,"Pending · 2 turns");
 await ask(page,"Open the onward door.");await act(page);await travelTo(page,"Review journey to Echo’s Threshold");await expect(page.getByText(/Echo received a report/)).toBeVisible();await act(page);
 await checkJournal(page,"Delivered");await ask(page,"Try the screen against Echo.");await expect(page.getByText("55% chance",{exact:true})).toBeVisible();await page.screenshot({path:info.outputPath("echo-adapts.png"),fullPage:true});
});
test("backtracking retrieves the same room while an old pending AI response cannot execute after travel preview",async({page})=>{
 await seed(page,1);let release!:()=>void;
 await page.route("**/api/living-dungeon/journey",async route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await new Promise<void>(r=>release=r);await route.fulfill({contentType:"application/json",body:JSON.stringify({source:"ai",proposal:wait,message:"",revision:w.turn,runId:w.runId,requestId:b.requestId})}).catch(()=>{});});
 await page.goto("/living-dungeon");await ask(page,"Wait with Kevin.");await expect(page.getByText("Tilly is considering your idea…")).toBeVisible();await travelTo(page,"Return to The Watch Room");release();await act(page);await currentRoom(page,"The Watch Room");await expect(page.getByRole("button",{name:"Inspect Gary",exact:true})).toBeVisible();
 expect(restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY))!))!.room).toBe(0);
});
test("stopping a queued report and extinguishing a flame are reflected in the room",async({page},info)=>{
 await seed(page,2);await setup(page,[
  proposal([effect({kind:"craft",materials:["archive-boards"],name:"Archive lever",traits:["wooden","portable","tool"],text:"A sturdy wooden lever.",place:"player"})]),
  proposal([effect({kind:"tag",target:"conduit",tag:"open",enabled:false}),effect({kind:"pour",target:"archive-torch",materials:["water-jug"]})]),
 ]);
 await page.goto("/living-dungeon");
 const torch=page.getByRole("button",{name:"Inspect Wall torch",exact:true});
 await expect(torch.locator("image")).toHaveAttribute("href","/living-dungeon/items/wall-torch-lit-v1.webp");
 await closePanel(page);await torch.click();await expect(page.getByRole("img",{name:"Wall torch",exact:true})).toHaveAttribute("data-torch-state","lit");
 await closePanel(page);await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("lit-archive-room.png")});
 await ask(page,"Build a lever in view of the witness.");await act(page);
 await checkJournal(page,"Pending · 2 turns");
 await ask(page,"Close the conduit and pour water on the torch.");await act(page);
 await checkJournal(page,"Stopped");
 await expect(page.getByRole("button",{name:"Inspect Report conduit",exact:true})).toContainText("STOPPED");
 await expect(torch).toContainText("UNLIT");await expect(torch.locator("image")).toHaveAttribute("href","/living-dungeon/items/wall-torch-unlit-v1.webp");
 await closePanel(page);await torch.click();await expect(page.getByRole("img",{name:"Wall torch",exact:true})).toHaveAttribute("data-torch-state","unlit");
 await expect(page.getByText("Now: Back wall · wooden, wet",{exact:true})).toBeVisible();
 await expect(page.getByLabel("Room conditions")).toContainText("Dark");
 await page.screenshot({path:info.outputPath("quiet-archive.png"),fullPage:true});
 await closePanel(page);await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("unlit-archive-room.png")});
 await page.reload();await expect(torch.locator("image")).toHaveAttribute("href","/living-dungeon/items/wall-torch-unlit-v1.webp");
});
test("corrupt and cross-tab saves cannot be overwritten",async({page})=>{
 await page.addInitScript(key=>localStorage.setItem(key,"broken"),SAVE_KEY);await setup(page,[wait]);await page.goto("/living-dungeon");await expect(page.getByText(/Existing data has been left untouched/)).toBeVisible();await ask(page,"Wait a moment.");await act(page);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("broken");
 await page.evaluate(key=>window.dispatchEvent(new StorageEvent("storage",{key,newValue:"changed"})),SAVE_KEY);await closePanel(page);await expect(page.getByRole("button",{name:"Reload the updated room"})).toBeVisible();if(onPhone(page))await expect(page.getByRole("button",{name:"What happened"})).toBeDisabled();else await expect(page.getByRole("button",{name:"Consider my idea",exact:true})).toBeDisabled();
});

test("asking Gary for terms is a conversation, not a successful rescue or accepted deal",async({page},info)=>{
 await setup(page,[proposal([effect({target:"player",text:"What do you want in exchange for freeing Milo?"}),effect({text:"Promise to bring my key back before you leave. I need to keep this job."})])]);
 await page.goto("/living-dungeon");await ask(page,"Ask Gary what he wants in exchange for freeing Milo.");
 await expect(page.getByText("A conversation",{exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"What you would say",exact:true})).toBeVisible();
 await expect(page.getByText("100% chance",{exact:true})).toHaveCount(0);
 await act(page);
 if(onPhone(page))await openPanel(page,"rook");
 await expect(page.getByRole("status")).toContainText("You talked.");
 await expect(page.getByRole("status")).toContainText("Promise to bring my key back");
 await expect(page.getByRole("status")).not.toContainText("It worked.");
 const world=restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY))!))!;
 expect(world.turn).toBe(1);expect(world.garyPermission).toBe(false);expect(world.agreements).toEqual([]);
 expect(world.things.find(t=>t.id==="milo")!.tags).toContain("bound");expect(world.things.find(t=>t.id==="key")!.place).toBe("gary");
 await page.screenshot({path:info.outputPath("gary-conversation.png"),fullPage:true});
});
