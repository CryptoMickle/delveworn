import { expect, test } from "@playwright/test";
const key = "delveworn_analytics_consent_v1";
const game = "/challenge/2026-W49?v=3";
let realAnalyticsScript: string;
test.beforeAll(async ({ request }) => {
  const response = await request.get("https://delveworn.app/_vercel/insights/script.js");
  expect(response.ok()).toBeTruthy();
  realAnalyticsScript = await response.text();
});

test.beforeEach(async ({ context, baseURL }) => {
  // The deployed app enforces HTTPS. WebKit also upgrades localhost assets;
  // remove only that directive for this HTTP-only local test server.
  if (baseURL?.startsWith("http://127.0.0.1:")) {
    await context.route(`${baseURL}/**`, async route => {
      if (!route.request().isNavigationRequest()) return route.continue();
      const response = await route.fetch();
      const headers = response.headers();
      headers["content-security-policy"] = (headers["content-security-policy"] ?? "").replace(/;?\s*upgrade-insecure-requests/g, "");
      await route.fulfill({ response, headers });
    });
  }
  await context.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
});

async function capture(page: import("@playwright/test").Page) {
  const events: Record<string, unknown>[] = [];
  const scripts: string[] = [];
  const endpoints = new Set<string>();
  await page.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.resourceType() === "script" && url.pathname.endsWith("/script.js")) {
      // Production can rewrite Vercel's default path. Identify the SDK by its
      // script metadata and use its declared intake URLs instead of a fixed path.
      const metadata = await page.evaluate(src => {
        const script = Array.from(document.scripts).find(s => s.src === src);
        return script?.dataset.sdkn === "@vercel/analytics/next" ? { ...script.dataset } : null;
      }, request.url());
      if (metadata) {
        scripts.push(request.url());
        for (const kind of ["view", "event", "session"]) {
          endpoints.add(new URL(metadata[`${kind}Endpoint`] ?? `/_vercel/insights/${kind}`, url.origin).href);
        }
        if (url.pathname === "/_vercel/insights/script.js") {
          await route.fulfill({ contentType: "application/javascript", body: realAnalyticsScript });
        } else {
          await route.fulfill({ response: await route.fetch() });
        }
        return;
      }
    }
    if (endpoints.has(request.url())) {
      if (request.method() === "POST") events.push(request.postDataJSON());
      await route.fulfill({ status: 200, body: "{}" });
      return;
    }
    await route.fallback();
  });
  return { events, scripts };
}

async function markerKeys(page: import("@playwright/test").Page) {
  return page.evaluate(() => Object.keys(localStorage).filter(k => /^delveworn_weekly_(last_challenge|started|completed)_v/.test(k) || k === "__va_attribution"));
}

test("declining keeps analytics off and game progress survives a reload", async ({ page }, info) => {
  const network = await capture(page);
  await page.goto(game);
  await expect(page.getByRole("heading", { name: "Storage & analytics" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("consent-banner.png") });
  expect(network.scripts).toEqual([]);
  expect(network.events).toEqual([]);
  await page.getByRole("button", { name: "Decline analytics", exact: true }).click();
  await page.getByRole("button", { name: /Start run/ }).click();
  const main = page.locator("main[data-challenge-id]");
  await expect(main).toHaveAttribute("data-descent-phase", "explore");
  const saved = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== "delveworn_analytics_consent_v1")));
  expect(Object.keys(saved).length).toBeGreaterThan(0);
  expect(await markerKeys(page)).toEqual([]);
  await page.reload();
  await expect(main).toHaveAttribute("data-descent-phase", "explore");
  await expect(page.locator("#privacy-settings")).toHaveCount(0);
  expect(network.scripts).toEqual([]);
  expect(network.events).toEqual([]);
});

test("allowing enables measurement; withdrawing stops it without losing saves", async ({ page }) => {
  const network = await capture(page);
  await page.goto(game);
  await page.getByRole("button", { name: "Allow analytics", exact: true }).click();
  await expect.poll(() => network.events.length).toBeGreaterThan(0);
  await page.getByRole("button", { name: /Start run/ }).click();
  await expect.poll(() => network.events.some(e => e.en === "challenge_started")).toBe(true);
  expect((await markerKeys(page)).length).toBeGreaterThan(0);
  expect(network.events.every(e => !String(e.o).includes("?"))).toBe(true);
  await page.getByRole("button", { name: "Privacy settings", exact: true }).click();
  await page.getByRole("button", { name: "Decline analytics", exact: true }).click();
  expect(await markerKeys(page)).toEqual([]);
  const count = network.events.length;
  // A previously downloaded vendor script must also obey withdrawal.
  await page.evaluate(() => {
    const w = window as unknown as { va: (...args: unknown[]) => void };
    w.va("event", { name: "must_not_send" });
    w.va("pageview", { path: "/after-withdrawal" });
  });
  await page.reload();
  await expect(page.locator("main[data-challenge-id]")).toHaveAttribute("data-descent-phase", "explore");
  expect(network.events.length).toBe(count);
  expect(network.scripts.length).toBe(1);
  await page.getByRole("button", { name: "Privacy settings", exact: true }).click();
  await page.getByRole("button", { name: "Allow analytics", exact: true }).click();
  await expect.poll(() => network.events.length).toBeGreaterThan(count);
});

test("expired permission clears only analytics and asks again", async ({ page }) => {
  const network = await capture(page);
  await page.addInitScript(key => {
    localStorage.setItem(key, JSON.stringify({ version: 1, choice: "granted", savedAt: Date.now() - 181 * 86400000 }));
    localStorage.setItem("delveworn_weekly_started_v3:old", "1");
    localStorage.setItem("__va_attribution", "{}");
    localStorage.setItem("saved-game-test", "keep");
  }, key);
  await page.goto("/");
  await expect(page.locator("#privacy-settings")).toBeVisible();
  await expect.poll(() => markerKeys(page)).toEqual([]);
  expect(await page.evaluate(() => localStorage.getItem("saved-game-test"))).toBe("keep");
  expect(network.scripts).toEqual([]);
});

test("withdrawal in another tab stops an already loaded analytics script", async ({ page, context }) => {
  const network = await capture(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Allow analytics", exact: true }).click();
  await expect.poll(() => network.events.length).toBeGreaterThan(0);
  const second = await context.newPage();
  await capture(second);
  await second.goto("/");
  await second.getByRole("button", { name: "Privacy settings", exact: true }).click();
  await second.getByRole("button", { name: "Decline analytics", exact: true }).click();
  const count = network.events.length;
  await page.evaluate(() => (window as unknown as { va: (...args: unknown[]) => void }).va("event", { name: "after-cross-tab-withdrawal" }));
  await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).choice, key)).toBe("denied");
  // Give an erroneous asynchronous send time to reach the network.
  await page.waitForTimeout(250);
  expect(network.events.length).toBe(count);
});

test("a failed storage write still withdraws analytics in the current tab", async ({ page }) => {
  const network = await capture(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Allow analytics", exact: true }).click();
  await expect.poll(() => network.events.length).toBeGreaterThan(0);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("storage blocked"); }; });
  await page.getByRole("button", { name: "Privacy settings", exact: true }).click();
  await page.getByRole("button", { name: "Decline analytics", exact: true }).click();
  await expect(page.locator("#privacy-settings").getByRole("alert")).toContainText("Analytics is off in this tab");
  const count = network.events.length;
  await page.evaluate(() => (window as unknown as { va: (...args: unknown[]) => void }).va("event", { name: "after-failed-write" }));
  // Give an erroneous asynchronous send time to reach the network.
  await page.waitForTimeout(250);
  expect(network.events.length).toBe(count);
});
