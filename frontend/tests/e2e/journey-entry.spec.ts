import { test, expect } from "@playwright/test";
import { SAVE_KEY, GUIDE_SAVE_KEY } from "../../app/living-dungeon/journey/engine";
import { closePanel } from "./journey-navigation";

test("the home page explains direct attempts and opens independent practice", async ({ page }, info) => {
  await page.addInitScript(key => localStorage.setItem(key, "untouched-main-expedition"), SAVE_KEY);
  await page.goto("/");
  await page.getByRole("button", { name: "The Living Dungeon · Experimental", exact: true }).click();
  await expect(page.getByText(/Sending starts the action; Tilly asks if she needs a detail/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("home-entry.png"), fullPage: true });
  await page.getByRole("link", { name: "Learn by trying · separate practice →", exact: true }).click();
  await expect(page).toHaveURL(/\/living-dungeon\/learn$/);
  await expect(page.getByRole("group", { name: /^Room floor\./ })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("untouched-main-expedition");
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
});

test("practice guidance follows inspection without making a move or imposing a script", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(key => localStorage.setItem(key, "untouched-main-expedition"), SAVE_KEY);
  await page.goto("/living-dungeon/learn");
  await expect(page.getByRole("button", { name: "Practice help", exact: true })).toContainText("Look at Gary or Milo");
  await page.getByRole("button", { name: "Inspect Gary", exact: true }).click();
  await closePanel(page);
  await expect(page.getByRole("button", { name: "Practice help", exact: true })).toContainText("Sending starts your attempt");
  await page.getByRole("button", { name: "Practice help", exact: true }).click();
  const guide = page.getByRole("region", { name: "Learn by trying", exact: true });
  await expect(guide.getByRole("heading", { name: "Tell Tilly what you want to try." })).toBeVisible();
  await expect(guide).toContainText("There is no required phrase or single solution.");
  await expect(guide).toContainText("sending your recording starts the attempt");
  await expect(guide).toContainText("Tilly asks for a detail before acting");
  await expect(guide.getByRole("link", { name: "return to your journeys", exact: true })).toHaveAttribute("href", "/living-dungeon/journeys");
  await page.screenshot({ path: info.outputPath("practice-help.png") });
  expect(await page.evaluate(key => localStorage.getItem(key), GUIDE_SAVE_KEY)).toBeNull();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("untouched-main-expedition");
});

test("older modes keep their routes and make the current game easy to find", async ({ page }, info) => {
  await page.addInitScript(key => localStorage.setItem(key, "untouched-main-expedition"), SAVE_KEY);
  for (const mode of ["tutorial", "classic", "expedition", "freeplay"]) {
    await page.goto(`/living-dungeon/${mode}`);
    const notice = page.getByRole("complementary", { name: "Earlier game mode", exact: true });
    await expect(notice).toContainText("earlier version");
    await expect(notice.getByRole("link", { name: "Play the current game →" })).toHaveAttribute("href", "/living-dungeon/journeys");
    await expect(notice.getByRole("link", { name: "Learn by trying · separate practice" })).toHaveAttribute("href", "/living-dungeon/learn");
    expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe("untouched-main-expedition");
    if (mode === "tutorial") {
      await expect(notice).toContainText("earlier tactical rules and plan previews");
      await page.screenshot({ path: info.outputPath("earlier-tutorial.png") });
    }
  }
  await page.getByRole("navigation", { name: "Current Living Dungeon" }).getByRole("link", { name: "Learn by trying · separate practice" }).click();
  await expect(page).toHaveURL(/\/living-dungeon\/learn$/);
});
