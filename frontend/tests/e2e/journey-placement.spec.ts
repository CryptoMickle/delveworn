import { test, expect, type Page } from "@playwright/test";
import { fixture, effect, proposal } from "../fixtures/journey";
import { here, SAVE_KEY, newSave, restoreSave, resolve, type Save, type Proposal, type Place } from "../../app/living-dungeon/journey/engine";

import { closePanel, openPanel, onPhone } from "./journey-navigation";

async function seed(page: Page, save: Save) {
  await page.addInitScript(({key,value}) => localStorage.setItem(key,value), {key:SAVE_KEY,value:JSON.stringify(save)});
  await page.goto("/living-dungeon/archive/original");
  await expect(page.getByLabel("The room as it is now")).toBeVisible();
}
function add(save: Save, p: Proposal) {
  const result = resolve(restoreSave(save)!, p, 0);
  expect(result.success).toBe(true);
  save.entries.push({proposal:p,roll:0});
}
async function inspectAll(page: Page) {
  const room = page.getByLabel("The room as it is now");
  const buttons = room.getByRole("button", {name:/^Inspect /});
  for(let i=0;i<await buttons.count();i++) {
    const button=buttons.nth(i), name=(await button.getAttribute("aria-label"))!.slice(8);
    await closePanel(page);await button.scrollIntoViewIfNeeded();
    const box=(await button.boundingBox())!;
    // Use the actual centre, so an overlapping invisible target cannot silently select a neighbour.
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
    await expect(page.getByRole("heading", {name,exact:true,level:3})).toBeVisible();
  }
  await closePanel(page);
}
for(const room of [0,1,2,3]) test(`all scene targets and all belongings can be inspected in room ${room+1}`, async({page},info)=>{
  await seed(page,room === 0 ? newSave() : fixture(room)); await inspectAll(page);
  const options=here(restoreSave(room === 0 ? newSave() : fixture(room))!);
  for(const item of options) {
    if(onPhone(page)) { await openPanel(page,"things");await page.getByRole("dialog").getByRole("button",{name:new RegExp(`^${item.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)}).click(); }
    else await page.getByLabel("Find a person or object").selectOption(item.id);
    await expect(page.getByRole("heading",{name:item.name,exact:true,level:3})).toBeVisible();
  }
  await closePanel(page);
  await page.getByLabel("The room as it is now").screenshot({path:info.outputPath(`room-${room+1}.png`)});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
for(const [room,npc] of ["gary","kevin","witness","echo"].entries()) for(const place of ["entry","table","gate"] as Place[]) test(`three people stay selectable together at ${place} with ${npc}`,async({page},info)=>{
  const save=fixture(room);
  add(save,proposal(["player","milo",npc].map(target=>effect({kind:"move",target,place})),{risk:"bold"}));
  await seed(page,save);await inspectAll(page);
  await page.getByLabel("The room as it is now").screenshot({path:info.outputPath(`people-${place}.png`)});
});
test("moved belongings, constructions, attached support and sound stay with their locations",async({page},info)=>{
  const save=fixture(1), w=restoreSave(save)!;
  const screen=w.things.find(t=>t.tags.includes("barrier"))!;
  add(save,proposal([
    effect({kind:"brace",target:"stores-door",materials:[screen.id]}),
    ...["water-jug","stores-water","bell"].map(target=>effect({kind:"move",target,place:"entry"})),
    effect({kind:"craft",materials:["canvas"],name:"Canvas bundle",traits:["cloth","portable"],text:"Folded canvas.",place:"entry"}),
    effect({kind:"craft",materials:["rope"],name:"Coiled rope",traits:["flexible","portable"],text:"A loop of rope.",place:"entry"}),
  ]));
  add(save,proposal([effect({kind:"sound",target:"bell"})]));
  await seed(page,save);await inspectAll(page);
  // Dropped entrance belongings must not float near the back wall when the foreground fills up.
  const painting=page.getByLabel("The room as it is now").locator("[data-light]");
  const bounds=(await painting.boundingBox())!;
  for(const name of ["Water jug", "Kevin’s water jug", "Brass bell", "Canvas bundle", "Coiled rope"]) {
    const target=painting.getByRole("button",{name:`Inspect ${name}`,exact:true});
    if(await target.count()) {
      const item=(await target.boundingBox())!;
      expect((item.y+item.height-bounds.y)/bounds.height).toBeGreaterThanOrEqual(.59);
      expect((item.x+item.width/2-bounds.x)/bounds.width).toBeLessThan(.41);
    }
  }
  const door=page.getByRole("button",{name:"Inspect Onward door",exact:true});
  await expect(door.getByRole("img",{name:"The gate is held open by a support"})).toBeVisible();
  await expect(page.getByRole("button",{name:`Inspect ${screen.name}`,exact:true})).toHaveCount(0);
  if(onPhone(page)) { await openPanel(page,"things");await expect(page.getByRole("dialog").getByRole("button",{name:/^Cloaked screen/})).toContainText("Attached to Onward door");await page.getByRole("dialog").getByRole("button",{name:/^Cloaked screen/}).click(); } else await page.getByLabel("Find a person or object").selectOption(screen.id);
  await expect(page.getByRole("heading",{name:screen.name,exact:true,level:3})).toBeVisible();
  if(!onPhone(page))await expect(page.getByLabel("Find a person or object").locator(`option[value="${screen.id}"]`)).toContainText("Attached to Onward door");
  await closePanel(page);await expect(page.getByRole("img",{name:"Last sound: Brass bell"})).toBeVisible();
  await page.getByLabel("The room as it is now").screenshot({path:info.outputPath("moved-and-braced.png")});
});

test("sound stays where it happened and carried fire follows its holder",async({page})=>{
  const save=fixture(1);
  add(save,proposal([
    effect({kind:"move",target:"bell",place:"gate"}),
    effect({kind:"sound",target:"bell"}),
    effect({kind:"move",target:"bell",place:"entry"}),
    effect({kind:"move",target:"player",place:"gate"}),
    effect({kind:"tag",target:"canvas",tag:"burning",enabled:true}),
  ],{risk:"bold"}));
  await seed(page,save);
  const painting=page.getByLabel("The room as it is now").locator("[data-light]");
  const bounds=(await painting.boundingBox())!;
  const bell=(await painting.getByRole("button",{name:"Inspect Brass bell",exact:true}).boundingBox())!;
  const sound=(await page.getByRole("img",{name:"Last sound: Brass bell"}).boundingBox())!;
  expect(bell.x+bell.width/2).toBeLessThan(bounds.x+bounds.width*.41);
  expect(sound.x+sound.width/2).toBeGreaterThan(bounds.x+bounds.width*.75);
  const fire=(await page.getByRole("img",{name:"Spare canvas: burning",exact:true}).boundingBox())!;
  const player=(await painting.getByRole("button",{name:"Inspect You",exact:true}).boundingBox())!;
  expect(Math.abs(fire.x+fire.width/2-player.x-player.width/2)).toBeLessThan(2);
});
