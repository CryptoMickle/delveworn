import { test, expect, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave, restoreSave, travelProposal } from "../../app/living-dungeon/journey/engine";
import { effect as e, proposal as p, loan, rescue } from "../fixtures/journey";
import { append } from "../fixtures/journey-memory";
import { closePanel } from "./journey-navigation";

async function seed(page: Page, save = newLivingSave()) {
  await page.addInitScript(({ save, key, main }) => {
    if (!sessionStorage.getItem("scene-seeded")) { localStorage.setItem(key, JSON.stringify(save)); sessionStorage.setItem("scene-seeded", "yes"); }
    localStorage.setItem(main, "untouched-expedition");
  }, { save, key: GUIDE_SAVE_KEY, main: SAVE_KEY });
  await page.goto("/living-dungeon/learn", { waitUntil: "networkidle" });
  await expect(page.getByLabel("The room as it is now")).toBeVisible();
}
const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);

test("overflow materials are discoverable in the room and inspection spends no turn", async ({ page }, info) => {
  await seed(page);
  const before = await saved(page), materials = page.locator("details").filter({ has: page.locator("summary", { hasText: /^Materials ·/ }) });
  await expect(materials).toBeVisible();
  await materials.locator("summary").click();
  await expect(materials.getByRole("button", { name: /Loose planks/ })).toBeVisible();
  await page.screenshot({ path: info.outputPath("materials-open.png") });
  await materials.getByRole("button", { name: /Loose planks/ }).click();
  await expect(page.getByRole("heading", { name: "Loose planks", exact: true })).toBeVisible();
  await closePanel(page);
  await expect(materials).not.toHaveAttribute("open");
  await materials.locator("summary").click(); await page.keyboard.press("Escape");
  await expect(materials).not.toHaveAttribute("open");
  expect(await saved(page)).toBe(before);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("untouched-expedition");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("a connected cord is drawn at its target, both ends inspect and it survives reload", async ({ page }, info) => {
  const save = newLivingSave(); append(save, p([e({ kind: "connect", target: "bell", materials: ["rope"] })]));
  // Moving the bell must move its cord; it must not keep its former loose position.
  append(save, p([e({ kind: "move", target: "bell", place: "entry" })]));
  await seed(page, save);
  const room = page.getByLabel("The room as it is now"), line = room.locator('[data-link-material="rope"]');
  await expect(line).toHaveAttribute("data-link-target", "bell");
  await expect(line).toHaveAttribute("d", /^M[\d.]+ [\d.]+ Q/);
  await expect(room.getByRole("button", { name: "Inspect Coil of rope", exact: true })).toHaveCount(1);
  await room.getByRole("button", { name: "Inspect Coil of rope", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Coil of rope", exact: true })).toBeVisible();
  await page.getByLabel("Connected materials and objects").getByRole("button", { name: "Inspect Brass bell", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Brass bell", exact: true })).toBeVisible();
  await page.getByLabel("Connected materials and objects").getByRole("button", { name: "Inspect Coil of rope", exact: true }).click();
  await closePanel(page);
  const original = await saved(page), curve = await line.getAttribute("d");
  await room.screenshot({ path: info.outputPath("connected-bell.png") });
  await page.reload(); await expect(line).toHaveAttribute("d", curve!);
  expect(await saved(page)).toBe(original);
  // Detachment is a real recorded action; the picture must return to a loose coil.
  append(save, p([e({ kind: "detach", target: "rope" })]));
  append(save, p([e({ kind: "move", target: "rope", place: "entry" })]));
  await page.evaluate(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), { key: GUIDE_SAVE_KEY, save });
  await page.reload(); await expect(line).toHaveCount(0);
  await room.locator("summary", { hasText: /^Materials ·/ }).click();
  await expect(room.getByRole("button", { name: /Coil of rope.*By the entrance/ })).toBeVisible();
});

test("the loading ramp itself can be inspected and its supporting material found", async ({ page }, info) => {
  const save = newLivingSave(); append(save, loan); append(save, rescue); append(save, travelProposal(restoreSave(save)!, 1));
  append(save, p([e({ kind: "move", target: "hammer", place: "player" })]));
  append(save, p([e({ kind: "repair", target: "stores-door", materials: ["stores-boards"] })]));
  await seed(page, save);
  const before = await saved(page);
  await page.getByRole("button", { name: "Examine loading ramp", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Onward door", exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: "Loading ramp repaired with boards", exact: true })).toBeVisible();
  await page.getByLabel("Connected materials and objects").getByRole("button", { name: "Inspect Spare ramp boards", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Spare ramp boards", exact: true })).toBeVisible();
  await closePanel(page); await page.getByLabel("The room as it is now").screenshot({ path: info.outputPath("repaired-ramp.png") });
  expect(await saved(page)).toBe(before);
});

test("the player caption follows a paused walk and a new destination", async ({ page }) => {
  await seed(page);
  const floor = page.getByRole("group", { name: /^Room floor\./ }), player = page.locator('[data-person-id="player"]'), label = page.locator('[data-label-for="player"]');
  await floor.scrollIntoViewIfNeeded();
  const tap = async (left: number, top: number) => { const r = (await floor.boundingBox())!; await page.mouse.click(r.x + r.width * left / 100, r.y + r.height * top / 100); };
  const pause = async (fraction: number) => player.evaluate(async (el, f) => { const a = el.getAnimations()[0]; await a.ready; a.pause(); a.currentTime = Number(a.effect!.getTiming().duration) * f; }, fraction);
  // Captions may move aside to avoid a fixture. Their visible leader must
  // still end at the current head, including a paused or retargeted walk.
  const captionAnchor = () => floor.evaluate(el => {
    const room=el.getBoundingClientRect(),body=el.querySelector('[data-person-id="player"]')!.getBoundingClientRect();
    const text=el.querySelector('[data-label-for="player"]')!.getBoundingClientRect();
    const path=el.querySelector('[data-label-leader="player"]')?.getAttribute('d')?.match(/-?\d+(?:\.\d+)?/g)?.map(Number);
    const x=path?.length?room.x+path.at(-2)!/100*room.width:text.x+text.width/2;
    const error=path?.length?Math.hypot(x-body.x-body.width/2,room.y+path.at(-1)!/100*room.height-body.y-room.height/100):Math.abs(x-body.x-body.width/2);
    return {x,error};
  });
  await tap(80, 85); await expect(player).toHaveAttribute("data-walking", "true");
  await pause(.2); await expect.poll(async () => (await captionAnchor()).error).toBeLessThan(4);
  const first=await captionAnchor();
  await pause(.65); await expect.poll(async () => (await captionAnchor()).x-first.x).toBeGreaterThan(30);
  await expect.poll(async () => (await captionAnchor()).error).toBeLessThan(4);
  const visible = await player.boundingBox();
  await tap(14, 77); await expect(player).toHaveAttribute("data-walking", "true"); await pause(.05);
  await expect.poll(async () => (await captionAnchor()).error).toBeLessThan(4);
  expect(Math.abs((await captionAnchor()).x-visible!.x-visible!.width/2)).toBeLessThan(50);
  await expect(label).toBeVisible();
  await expect(player.locator("[data-avatar-facing]")).toHaveAttribute("data-avatar-facing", "left");
  expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(0);
});
