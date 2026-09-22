import { expect, type Page } from "@playwright/test";
export const onPhone = (page: Page) => (page.viewportSize()?.width ?? 1000) <= 700;
export async function closePanel(page: Page) {
  if (await page.getByRole("button", { name: "Close panel", exact: true }).isVisible()) await page.getByRole("button", { name: "Close panel", exact: true }).click();
}
export async function openPanel(page: Page, panel: "rook" | "travel" | "things" | "journal") {
  if (!onPhone(page)) return;
  await closePanel(page);
  if (panel === "travel") await page.getByRole("button", { name: "Open journey", exact: true }).click();
  else await page.getByRole("navigation", { name: "Room actions" }).getByRole("button", { name: panel === "rook" ? /Write to Tilly|Review plan|What happened|Tilly is thinking/ : panel === "things" ? "Things" : "Journal" }).click();
}
export async function compose(page: Page, words: string) {
  await openPanel(page, "rook");
  const next = page.getByRole("button", { name: "Try another idea", exact: true });
  if (await next.isVisible()) await next.click();
  await page.getByLabel("Describe your action and what you hope it will do.").fill(words);
  await page.getByRole("button", { name: "Consider my idea", exact: true }).click();
}
export async function travelTo(page: Page, name: string) { await openPanel(page, "travel"); await page.getByRole("button", { name, exact: true }).click(); }
export async function checkJournal(page: Page, text: string) {
  await openPanel(page, "journal");
  await expect(page.getByRole("region", { name: "What Echo knows" })).toContainText(text);
  await closePanel(page);
}
