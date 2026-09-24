import { test, expect } from "@playwright/test";
import { newLivingSave, restoreSave, GUIDE_SAVE_KEY, SAVE_KEY, travelProposal } from "../../app/living-dungeon/journey/engine";
import { roomLayout } from "../../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../../app/living-dungeon/journey/navigation";
import { loan, rescue } from "../fixtures/journey";
import { append } from "../fixtures/journey-memory";
import { compose, finishAction, closePanel } from "./journey-navigation";

test("real AI turns a handshake and a handover into checked physical actions", async ({ page }, info) => {
  test.skip(process.env.LIVING_DUNGEON_LIVE_AI !== "1" || info.project.name !== "small-iphone-webkit", "Explicit opt-in for isolated production AI checks.");
  test.setTimeout(90_000);
  const save = newLivingSave(); append(save, loan); append(save, rescue); append(save, travelProposal(restoreSave(save)!, 1));
  await page.addInitScript(({ key, main, raw }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    localStorage.setItem(main, "preserved-live-main");
    crypto.getRandomValues = ((a: Uint32Array) => { a.fill(0); return a; }) as typeof crypto.getRandomValues;
  }, { key: GUIDE_SAVE_KEY, main: SAVE_KEY, raw: JSON.stringify(save) });
  await page.goto("/living-dungeon/learn");
  const replies = [];
  for (const [words, kind, target] of [["I walk over and shake Kevin's hand to thank him.", "contact", "kevin"], ["Take Kevin's hammer into my satchel. Kevin is friendly; walk close enough for the handover.", "move", "hammer"]]) {
    const response = page.waitForResponse(r => r.url().endsWith("/api/living-dungeon/journey") && r.request().method() === "POST");
    await compose(page, words); const reply = await (await response).json(); replies.push(reply);
    expect(reply.source).toBe("ai"); expect(reply.proposal.status).toBe("ready");
    expect(reply.proposal.effects.some((e: { kind: string; target: string }) => e.kind === kind && e.target === target)).toBe(true);
    await finishAction(page);
    const world = restoreSave(JSON.parse((await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY))!))!;
    expect(floorDistance(roomLayout(world).pointFor("player"), roomLayout(world).pointFor("kevin"))).toBeLessThanOrEqual(12.1);
    if (kind === "move") expect(world.things.find(t => t.id === "hammer")!.place).toBe("player");
  }
  await closePanel(page); await page.screenshot({ path: info.outputPath("live-contact.png"), fullPage: true });
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("preserved-live-main");
  await info.attach("live-contact-replies", { body: JSON.stringify(replies, null, 2), contentType: "application/json" });
});
