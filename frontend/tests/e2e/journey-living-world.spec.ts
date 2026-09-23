import {test,expect,type Page} from "@playwright/test";
import {newLivingSave,restoreSave,GUIDE_SAVE_KEY,SAVE_KEY,type Proposal} from "../../app/living-dungeon/journey/engine";
import {effect,proposal,loan,rescue,pack,supplies} from "../fixtures/journey";
import {compose,finishAction,openPanel,closePanel,travelTo,onPhone} from "./journey-navigation";
async function mock(page:Page,queue:Proposal[]) {
 await page.addInitScript(({main,practice,save})=>{localStorage.setItem(main,"preserved-production-expedition");if(!localStorage.getItem(practice))localStorage.setItem(practice,save);crypto.getRandomValues=((a:Uint32Array)=>{a.fill(0);return a;}) as typeof crypto.getRandomValues;},{main:SAVE_KEY,practice:GUIDE_SAVE_KEY,save:JSON.stringify(newLivingSave())});
 let index=0;
 await page.route("**/api/living-dungeon/journey",route=>{const body=route.request().postDataJSON(),world=restoreSave(body.save)!;return route.fulfill({json:{source:"ai",proposal:queue[index++],message:"",runId:world.runId,revision:world.turn,requestId:body.requestId}});});
}
const world=async(page:Page)=>restoreSave(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),GUIDE_SAVE_KEY))!))!;
const friendly=(id:string,door:string)=>proposal([effect({kind:"tag",target:id,tag:"friendly",enabled:true}),effect({kind:"tag",target:door,tag:"open",enabled:true}),effect({target:id,text:"You have my permission. The gate is open."})],{risk:"uncertain"});
test("a new journey uses the repaired ramp, keeps a preference and visibly completes all four rooms",async({page},info)=>{
 await mock(page,[loan,rescue,pack,supplies,proposal([effect({kind:"repair",target:"stores-door",materials:["stores-boards"]})]),friendly("witness","archive-door"),friendly("echo","echo-door")]);
 await page.goto("/living-dungeon/learn");
 await openPanel(page,"journal");await page.getByLabel("A preference or correction").fill("Keep Milo safe and avoid new fires.");await page.getByRole("button",{name:"Remember this · no turn"}).click();await expect.poll(async()=>(await world(page)).living!.notes.length).toBe(1);expect((await world(page)).turn).toBe(0);
 for(const text of ["Borrow Gary's key.","Free Milo, return the key and open the gate.","Pack our materials."]){await compose(page,text);await finishAction(page);}
 await expect(page.getByLabel("Room conditions")).toContainText("gate is open");
 await travelTo(page,"Go to Kevin’s Stores");await finishAction(page);
 await expect(page.getByRole("img",{name:"Collapsed loading ramp"})).toBeVisible();await expect(page.getByLabel("Room conditions")).toContainText("collapsed ramp");
 await compose(page,"Ask Kevin for supplies.");await finishAction(page);await compose(page,"Repair the ramp with the boards and hammer.");await finishAction(page);
 await expect(page.getByRole("img",{name:"Loading ramp repaired with boards"})).toBeVisible();await page.screenshot({path:info.outputPath("repaired-ramp.png"),fullPage:true});
 await travelTo(page,"Go to The Listening Archive");await finishAction(page);await compose(page,"Ask Witness to let us pass.");await finishAction(page);
 await travelTo(page,"Go to Echo’s Threshold");await finishAction(page);await compose(page,"Persuade Echo to open the final gate.");await finishAction(page);await travelTo(page,"Leave for the surface");await finishAction(page);
 await closePanel(page);await expect(page.getByText("You found your way.",{exact:true}).first()).toBeVisible();await expect(page.getByLabel("Room conditions")).toContainText("complete");
 expect((await world(page)).won).toBe(true);expect((await world(page)).living!.notes[0].text).toMatch(/Milo safe/);expect(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY)).toBe("preserved-production-expedition");
 await page.screenshot({path:info.outputPath("personal-ending.png"),fullPage:true});await page.reload();expect((await world(page)).won).toBe(true);
});
test("selection and unresolved questions follow a short answer, with no turn until it is clear",async({page})=>{
 const clarification=proposal([],{status:"clarify",reason:"Which cord should I tie to the bell?"});await mock(page,[clarification,proposal([effect({kind:"connect",target:"bell",materials:["rope"]})])]);
 const bodies:Record<string,unknown>[]=[];page.on("request",r=>{if(r.url().endsWith("/api/living-dungeon/journey"))bodies.push(r.postDataJSON());});
 await page.goto("/living-dungeon/learn");await page.getByRole("button",{name:"Inspect Brass bell",exact:true}).click();await compose(page,"Tie something to this.");await expect(page.getByRole("heading",{name:"One thing to work out."})).toBeVisible();expect((await world(page)).turn).toBe(0);
 await compose(page,"The rope.");await finishAction(page);expect(bodies[1].conversation).toMatchObject({selected:"bell",turns:[{attempt:"Tie something to this.",question:"Which cord should I tie to the bell?"}]});expect((await world(page)).living!.links).toContainEqual({target:"bell",material:"rope",kind:"tether"});
 await openPanel(page,"rook");await expect(page.getByLabel("Describe your action and what you hope it will do.")).toBeVisible();
});
test("walking while Tilly thinks retains and executes the pending idea exactly once",async({page})=>{
 await mock(page,[]);let release!:()=>void;
 await page.route("**/api/living-dungeon/journey",async route=>{const b=route.request().postDataJSON(),w=restoreSave(b.save)!;await new Promise<void>(r=>release=r);await route.fulfill({json:{source:"ai",proposal:proposal([effect({kind:"wait"})]),runId:w.runId,revision:w.turn,requestId:b.requestId}});});
 await page.goto("/living-dungeon/learn");await compose(page,"Wait while I look around.");await expect.poll(()=>!!release).toBe(true);await closePanel(page);
 const floor=page.getByRole("group",{name:/Room floor/});await floor.focus();await page.keyboard.press("ArrowRight");
 expect((await world(page)).turn).toBe(0);release();await finishAction(page);expect((await world(page)).turn).toBe(1);
 if(onPhone(page))await openPanel(page,"rook");await expect(page.getByLabel("Describe your action and what you hope it will do.")).toBeVisible();
});
