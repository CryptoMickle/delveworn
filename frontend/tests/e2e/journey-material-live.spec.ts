import { test, expect } from "@playwright/test";
import { newLivingSave, restoreSave, GUIDE_SAVE_KEY, SAVE_KEY } from "../../app/living-dungeon/journey/engine";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";
import { compose, finishAction, closePanel } from "./journey-navigation";

test("real AI uses the loose water flask through a checked gathering and pouring action", async ({ page }, info) => {
  test.skip(process.env.LIVING_DUNGEON_LIVE_AI !== "1" || info.project.name !== "small-iphone-webkit", "Opt-in production AI test in isolated practice.");
  test.setTimeout(90_000);
  await page.addInitScript(({ key, main, save }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save));
    localStorage.setItem(main, "material-live-main-preserved");
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { key: GUIDE_SAVE_KEY, main: SAVE_KEY, save: newLivingSave() });
  await page.goto("/living-dungeon/learn");
  const response = page.waitForResponse(r => r.url().endsWith("/api/living-dungeon/journey") && r.request().method() === "POST");
  await compose(page, "Pour one measure of water from the flask over the wall torch to put it out.");
  const reply = await (await response).json();
  expect(reply.source).toBe("ai"); expect(reply.proposal.status).toBe("ready");
  expect(reply.proposal.effects.some((e: { kind: string; target: string; materials: string[] }) => e.kind === "pour" && e.target === "torch" && e.materials.includes("water-jug"))).toBe(true);
  await finishAction(page);
  const world = restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY))!))!;
  expect(world.things.find(t => t.id === "water-jug")!.place).toBe("player"); expect(world.things.find(t => t.id === "water-jug")!.water).toBe(1);
  expect(world.things.find(t => t.id === "torch")!.tags).not.toContain("burning");
  expect(floorDistance(roomLayout(world).pointFor("player"), roomLayout(world).pointFor("torch"))).toBeLessThanOrEqual(11.1);
  await closePanel(page); await page.screenshot({ path: info.outputPath("live-material.png"), fullPage: true });
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("material-live-main-preserved");
  await info.attach("live-material-reply", { body: JSON.stringify(reply, null, 2), contentType: "application/json" });
});
