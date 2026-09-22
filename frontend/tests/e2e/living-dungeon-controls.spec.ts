import { test, expect } from "@playwright/test";

test("planning is the default; inspection preserves a preview and immediate actions require an explicit choice", async ({ page }) => {
  await page.goto("/living-dungeon/classic");
  await page.getByRole("button", { name: "◇ Protect the innocent before me", exact: true }).click();
  await page.getByRole("button", { name: "Yes. Remember it that way →", exact: true }).click();
  const game = page.getByTestId("mind-game");
  await expect(game).toHaveAttribute("data-revision", "1");
  await page.getByRole("button", { name: "ϟ Plan storm 4 energy", exact: true }).click();
  await expect(game).toHaveAttribute("data-revision", "1");
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  await page.getByLabel("Inspect a character or object").selectOption("guardian");
  await expect(page.getByRole("heading", { name: "Gary · Goblin", exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Examine freely", exact: true }).click();
  await expect(game).toHaveAttribute("data-revision", "2");
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toBeEnabled();
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "0");
  await page.getByRole("button", { name: "Change", exact: true }).click();
  await page.getByRole("button", { name: "Enable immediate actions", exact: true }).click();
  await page.getByRole("button", { name: "╱ Attack 1 turn", exact: true }).click();
  await expect(game).toHaveAttribute("data-revision", "2");
  await expect(page.getByRole("button", { name: "Execute the plan →", exact: true })).toHaveCount(0);
  await page.getByRole("group", { name: /^Dungeon floor/ }).press("w");
  await expect(game).toHaveAttribute("data-revision", "3");
  await expect(page.getByTestId("mind-board")).toHaveAttribute("data-turn", "1");
});
