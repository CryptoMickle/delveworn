import { test, expect, type Page } from "@playwright/test";
import { createRun } from "../../app/living-dungeon/mind/engine";
import { FIRST_EXPEDITION, EXPEDITION_SAVE_KEY } from "../../app/living-dungeon/mind/campaign";
import { envelope, SAVE_KEY } from "../../app/living-dungeon/mind/storage";

async function commit(page: Page) {
  await page.getByRole("button", { name: "Execute the plan →", exact: true }).click();
  await expect(page.getByText("PLAN IN MOTION", { exact: true })).not.toBeVisible({ timeout: 30000 });
}
async function rescue(page: Page) {
  await page.getByText("Need an example? Compare complete plans", { exact: true }).click();
  await page.getByRole("button", { name: /^01 Create a hidden opening/ }).click();
  await commit(page);
}
async function descend(page: Page, room: number) {
  const atExit = page.getByRole("button", { name: "Go deeper ↓", exact: true });
  if (!await atExit.isVisible()) {
    await page.getByRole("button", { name: "Go to the stairs →", exact: true }).click(); await commit(page);
  }
  await atExit.click(); await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", String(room + 1));
}

test("a new player starts six rooms from Echo and gets the right report explanation", async ({ page }) => {
  await page.goto("/living-dungeon/classic");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-campaign", FIRST_EXPEDITION);
  await expect(page.getByRole("region", { name: "The room", exact: true })).toContainText("ROOM 1 OF 6");
  await page.getByLabel("Inspect a character or object").selectOption("relay");
  await expect(page.getByTestId("board-inspection")).toContainText("From chamber 2");
  await expect(page.getByTestId("board-inspection")).not.toContainText("From chamber 5");
  await page.reload();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-campaign", FIRST_EXPEDITION);
});

test("an original journey stays intact while a separate short expedition is saved", async ({ page }) => {
  const original = JSON.stringify(envelope(createRun(12, "preserved-original")));
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: SAVE_KEY, value: original });
  await page.goto("/living-dungeon/classic");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-campaign", "original-chapter");
  await page.getByRole("link", { name: "Play the six-room expedition →", exact: true }).click();
  await expect(page).toHaveURL(/\/living-dungeon\/expedition$/);
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-campaign", FIRST_EXPEDITION);
  await page.getByRole("button", { name: "◇ Protect the innocent before me", exact: true }).click();
  await page.getByRole("button", { name: "Yes. Remember it that way →", exact: true }).click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "1");
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY)).toBe(original);
  expect(JSON.parse((await page.evaluate(key => localStorage.getItem(key), EXPEDITION_SAVE_KEY))!).campaign).toBe(FIRST_EXPEDITION);
  await page.getByRole("link", { name: "← Your original journey", exact: true }).click();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-campaign", "original-chapter");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-revision", "0");
});

test("six-room expedition plays through distinct goals, an earned favour and Echo", async ({ page }, info) => {
  test.setTimeout(260000);
  const saved = JSON.stringify(envelope(createRun(42, "six-room-browser", FIRST_EXPEDITION)));
  await page.addInitScript(({ key, value }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); }, { key: EXPEDITION_SAVE_KEY, value: saved });
  await page.route("**/api/living-dungeon/mind", route => route.fulfill({ status: 503, body: "offline test" }));
  await page.goto("/living-dungeon/expedition");
  await page.getByRole("button", { name: "◇ Protect the innocent before me", exact: true }).click();
  await page.getByRole("button", { name: "Yes. Remember it that way →", exact: true }).click();
  for (let room = 0; room < 6; room++) {
    await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", String(room));
    await page.getByTestId("mind-board").screenshot({ path: info.outputPath(`expedition-room-${room + 1}.png`) });
    if (room === 2) {
      const objective = page.getByRole("region", { name: "Recover Nell’s record" });
      await expect(objective).toContainText("Nell is a choice");
      await objective.getByRole("button", { name: /^Create darkness first/ }).click(); await commit(page);
      await objective.getByRole("button", { name: /^Reach and read the seal/ }).click(); await commit(page);
      await expect(page.getByRole("region", { name: "Next step", exact: true })).toContainText("Room complete");
      await expect(page.getByRole("region", { name: "Nell’s optional rescue", exact: true })).toContainText("You can leave with the record now");
    } else if (room === 3) {
      const objective = page.getByRole("region", { name: "Choose the report’s fate" });
      await expect(objective.getByRole("button", { name: /^No observed action to report yet/ })).toBeDisabled();
      await objective.getByRole("button", { name: /^Close this report route/ }).click(); await commit(page);
    } else {
      if (room === 4) {
        await page.getByRole("region", { name: "Kevin's supply routes", exact: true }).getByRole("button", { name: "Close the report route · 1 favour", exact: true }).click();
        await expect(page.getByRole("region", { name: "Kevin's supply routes", exact: true })).toContainText("0 favours owed");
      }
      await rescue(page);
      if (room === 0) await page.getByRole("button", { name: "Remember this rescue →", exact: true }).click();
      if (room === 4) {
        const guide = page.getByRole("region", { name: "Next step", exact: true });
        for (let turn = 0; turn < 16; turn++) {
          if (await guide.getByRole("heading", { name: "Room complete", exact: true }).isVisible()) break;
          await guide.getByRole("button", { name: /^(Show the way to the stairs|Preview a turn at the stairs) →$/ }).click(); await commit(page);
        }
        await expect(guide).toContainText("Room complete");
      }
      if (room === 5) {
        for (let hit = 0; hit < 10 && !await page.getByRole("region", { name: "Your expedition’s conclusion" }).isVisible(); hit++) {
          await page.getByRole("button", { name: "Preview a hidden attack →", exact: true }).click(); await commit(page);
        }
        const ending = page.getByRole("region", { name: "Your expedition’s conclusion" });
        await expect(ending).toContainText("YOUR FIRST EXPEDITION COMPLETE");
        await expect(ending).toContainText("Your private lessons stayed with Tilly");
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await ending.screenshot({ path: info.outputPath("six-room-conclusion.png") });
        await page.reload(); await expect(ending).toBeVisible();
      }
    }
    await descend(page, room);
  }
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", "6");
  await page.reload();
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-room", "6");
  await expect(page.getByTestId("mind-game")).toHaveAttribute("data-campaign", FIRST_EXPEDITION);
  await expect(page.getByRole("region", { name: "Recover Nell’s record", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Nell’s optional rescue", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Choose the report’s fate", exact: true })).toHaveCount(0);
});
