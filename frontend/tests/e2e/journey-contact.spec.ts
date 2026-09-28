import { test, expect, type Page } from "@playwright/test";
import { GUIDE_SAVE_KEY, SAVE_KEY, newLivingSave, restoreSave, travelProposal, type Save, type Proposal } from "../../app/living-dungeon/journey/engine";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { effect as e, proposal as p, loan, rescue } from "../fixtures/journey";
import { append } from "../fixtures/journey-memory";
import historical from "../fixtures/journey-v5-worlds.json";
import { compose, actionStarted, finishAction, closePanel } from "./journey-navigation";

const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY);
const scene = (page: Page) => page.getByLabel("The room as it is now");
function stores() { const save = newLivingSave(); append(save, loan); append(save, rescue); append(save, travelProposal(restoreSave(save)!, 1)); return save; }
async function seed(page: Page, save: Save) {
  await page.addInitScript(({ main, key, raw }) => {
    localStorage.setItem(main, "preserved-main-expedition");
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { main: SAVE_KEY, key: GUIDE_SAVE_KEY, raw: JSON.stringify(save) });
}
async function replies(page: Page, proposals: Proposal[]) {
  await page.route("**/api/living-dungeon/journey", route => {
    const b = route.request().postDataJSON(), world = restoreSave(b.save)!;
    return route.fulfill({ json: { source: "ai", proposal: proposals.shift(), revision: world.turn, runId: world.runId, requestId: b.requestId } });
  });
}
async function beat(page: Page, kind: string) {
  const controls = page.getByLabel("Room playback");
  const pause = controls.getByRole("button", { name: "Pause", exact: true });
  if (await pause.isVisible()) await pause.click();
  for (let i = 0; i < 30; i++) {
    if (await scene(page).locator(`[data-room-event="${kind}"]`).count()) return;
    await controls.getByRole("button", { name: "Next", exact: true }).click();
  }
  throw new Error(`Missing room beat ${kind}`);
}
async function visibleGap(page: Page, npc: string) {
  const points = await Promise.all(["You", npc].map(name => scene(page).getByRole("button", { name: `Inspect ${name}`, exact: true }).evaluate(el => ({ left: parseFloat((el as HTMLElement).style.left), top: parseFloat((el as HTMLElement).style.top) }))));
  return floorDistance(points[0], points[1]);
}

for (const who of ["Gary", "Quartermaster Kevin"]) test(`${who} hands over an item only after the checked walk and replay cannot transfer it twice`, async ({ page }, info) => {
  const kevin = who !== "Gary", save = kevin ? stores() : newLivingSave();
  await seed(page, save); await replies(page, [kevin ? p([e({ kind: "move", target: "hammer", place: "player" })]) : loan]);
  await page.goto("/living-dungeon/learn"); await compose(page, kevin ? "Take Kevin's hammer." : "Borrow Gary's key."); await actionStarted(page);
  await beat(page, "approach");
  await expect(scene(page).getByRole("button", { name: "Inspect You", exact: true })).toHaveAttribute("data-reaction", "approach");
  await beat(page, "transfer"); expect(await visibleGap(page, who)).toBeLessThanOrEqual(12.1);
  await scene(page).screenshot({ path: info.outputPath(kevin ? "kevin-handover.png" : "gary-handover.png") });
  await finishAction(page); const raw = await saved(page), world = restoreSave(JSON.parse(raw!))!;
  expect(world.things.find(t => t.id === (kevin ? "hammer" : "key"))!.place).toBe("player");
  await page.getByRole("button", { name: "Replay room action", exact: true }).click(); await finishAction(page);
  expect(await saved(page)).toBe(raw); await page.reload(); await expect(scene(page)).toBeVisible(); expect(await saved(page)).toBe(raw);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("preserved-main-expedition");
});

test("hand contact replans from a walk made while Tilly thinks and interrupting playback never repeats it", async ({ page }, info) => {
  const save = stores(), before = restoreSave(save)!.turn; await seed(page, save);
  let release!: () => void;
  await page.route("**/api/living-dungeon/journey", async route => {
    const b = route.request().postDataJSON(), w = restoreSave(b.save)!;
    await new Promise<void>(r => release = r);
    await route.fulfill({ json: { source: "ai", proposal: p([e({ kind: "contact", target: "kevin", name: "handshake" })]), revision: w.turn, runId: w.runId, requestId: b.requestId } });
  });
  await page.goto("/living-dungeon/learn"); await compose(page, "Shake Kevin's hand."); await expect.poll(() => !!release).toBe(true); await closePanel(page);
  const floor = page.getByRole("group", { name: /^Room floor/ }); await floor.focus(); await page.keyboard.press("ArrowLeft");
  const walked = restoreSave(JSON.parse((await saved(page))!))!; expect(walked.turn).toBe(before);
  release(); await actionStarted(page); await beat(page, "notice");
  await expect(scene(page).getByLabel("Room action")).toContainText("shake hands"); expect(await visibleGap(page, "Quartermaster Kevin")).toBeLessThanOrEqual(12.1);
  const result = restoreSave(JSON.parse((await saved(page))!))!;
  expect(result.turn).toBe(before + 1); expect(floorDistance(roomLayout(result).pointFor("player"), roomLayout(result).pointFor("kevin"))).toBeLessThanOrEqual(12.1);
  await scene(page).screenshot({ path: info.outputPath("handshake.png") });
  await floor.focus(); await page.keyboard.press("ArrowLeft");
  expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(before + 1);
  await page.reload(); await expect(scene(page)).toBeVisible(); expect(restoreSave(JSON.parse((await saved(page))!))!.turn).toBe(before + 1);
});

test("an old journey stays byte-for-byte intact until continued, then records both historical boundaries", async ({ page }) => {
  const old = historical.find(f => f.name === "v5-kevin-handover")!.save as Save;
  await seed(page, old); await replies(page, [p([e({ kind: "contact", target: "kevin", name: "handshake" })])]);
  await page.goto("/living-dungeon/learn"); await expect(scene(page)).toBeVisible(); expect(await saved(page)).toBe(JSON.stringify(old));
  await compose(page, "Shake Kevin's hand."); await finishAction(page);
  const continued = JSON.parse((await saved(page))!) as Save;
  expect(continued.version).toBe(11); expect(continued.spacingEntries).toBe(old.entries.length); expect(continued.legacyEntries).toBe(old.legacyEntries); expect(continued.contactEntries).toBe(old.entries.length);
  expect(continued.entries.slice(0, old.entries.length)).toEqual(old.entries); expect(restoreSave(continued)!.turn).toBe(restoreSave(old)!.turn + 1);
});
