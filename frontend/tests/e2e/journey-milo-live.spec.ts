import { writeFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { newLivingSave, restoreSave, travelProposal, GUIDE_SAVE_KEY, SAVE_KEY } from "../../app/living-dungeon/journey/engine";
import { activeHelper } from "../../app/living-dungeon/journey/milo-help";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";
import { loan, rescue } from "../fixtures/journey";
import { append } from "../fixtures/journey-memory";
import { compose, finishAction, closePanel } from "./journey-navigation";

for (const stores of [false, true]) test(`real AI asks Milo to fetch ${stores ? "Kevin's hammer" : "the water flask"}`, async ({ page }, info) => {
  test.skip(process.env.LIVING_DUNGEON_LIVE_AI !== "1" || info.project.name !== "small-iphone-webkit", "Opt-in public AI test in isolated practice.");
  test.setTimeout(120_000);
  const save = newLivingSave(); append(save, loan); append(save, rescue);
  if (stores) append(save, travelProposal(restoreSave(save)!, 1));
  const last = save.entries.at(-1)!;
  if ("proposal" in last) last.scene = { player: { left: 10, top: 85 }, milo: { left: 88, top: 82 } };
  const item = stores ? "hammer" : "water-jug";
  await page.addInitScript(({ key, main, save }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    localStorage.setItem(main, "milo-live-main-preserved");
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { key: GUIDE_SAVE_KEY, main: SAVE_KEY, save });
  await page.goto("/living-dungeon/learn");
  const response = page.waitForResponse(r => r.url().endsWith("/api/living-dungeon/journey") && r.request().method() === "POST");
  await compose(page, stores ? "Milo, fetch Kevin's spare hammer and bring it to me while I wait here." : "Milo, please fetch the water flask and bring it to me while I wait here.");
  const reply = await (await response).json();
  await writeFile(info.outputPath("real-ai-reply.json"), JSON.stringify(reply, null, 2));
  await info.attach("real-ai-reply", { body: JSON.stringify(reply, null, 2), contentType: "application/json" });
  expect(reply.source).toBe("ai"); expect(reply.proposal.status).toBe("ready");
  expect(reply.proposal.effects).toEqual(expect.arrayContaining([expect.objectContaining({ kind: "help", target: "milo", name: "bring", materials: [item] })]));
  await finishAction(page); await closePanel(page);
  const world = async () => restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY))!))!;
  expect(activeHelper(await world())).toBe(true);
  expect((await world()).things.find(t => t.id === item)!.place).not.toBe("player");
  await page.screenshot({ path: info.outputPath("live-milo-working.png") });
  for (let i = 0; i < 16 && activeHelper(await world()); i++) {
    await page.getByRole("button", { name: "Wait for Milo", exact: true }).click(); await finishAction(page);
  }
  const done = await world();
  expect(done.helper!.status).toBe("done"); expect(done.things.find(t => t.id === item)!.place).toBe("player");
  expect(floorDistance(roomLayout(done).pointFor("milo"), roomLayout(done).pointFor("player"))).toBeLessThanOrEqual(12.1);
  expect(roomLayout(done).pointFor("player")).toEqual({ left: 10, top: 85 });
  expect(done.things.filter(t => t.id === item)).toHaveLength(1);
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("milo-live-main-preserved");
  await page.screenshot({ path: info.outputPath("live-milo-delivered.png"), fullPage: true });
});
