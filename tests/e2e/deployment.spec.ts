import { test, expect } from "@playwright/test";

test("manifest, service worker, font and icons stay inside the deployment path", async ({
  page,
  baseURL,
}) => {
  await page.goto("./#/learn");
  const base = new URL(baseURL!).pathname;
  const manifest = await (
    await page.request.get(new URL("manifest.webmanifest", baseURL!).href)
  ).json();
  expect(manifest.start_url).toBe(base);
  expect(manifest.scope).toBe(base);
  expect(manifest.id).toBe(base);
  for (const icon of manifest.icons) {
    const url = new URL(icon.src, baseURL!);
    expect(url.pathname.startsWith(base)).toBe(true);
    expect((await page.request.get(url.href)).status()).toBe(200);
  }
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.fonts.check('16px "Golos Text"')),
  ).toBe(true);
  const scope = await page.evaluate(async () => {
    return (await navigator.serviceWorker.ready).scope;
  });
  expect(new URL(scope).pathname).toBe(base);
});

test("progress survives closing and reopening the browser process", async ({
  browserName,
  playwright,
  baseURL,
}, testInfo) => {
  const profile = testInfo.outputPath("persistent-profile");
  const engine = playwright[browserName];
  let context = await engine.launchPersistentContext(profile, {
    baseURL,
    headless: true,
  });
  try {
    let page = context.pages()[0] ?? (await context.newPage());
    await page.goto("./#/lesson/linux-01");
    await page.getByRole("button", { name: "Далее", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "⚙️ [КОМАНДА]" }),
    ).toBeVisible();
    await context.close();
    context = await engine.launchPersistentContext(profile, {
      baseURL,
      headless: true,
    });
    page = context.pages()[0] ?? (await context.newPage());
    await page.goto("./#/lesson/linux-01");
    await expect(
      page.getByRole("heading", { name: "⚙️ [КОМАНДА]" }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});

test("static hosted app makes no automatic requests to the local lab agent", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(":8765")) requests.push(request.url());
  });
  for (const path of [
    "environment",
    "practice",
    "incidents",
    "lab/LINUX-001",
  ]) {
    await page.goto(`./#/${path}`);
    await expect(page.locator("main h1")).toBeVisible();
  }
  expect(requests).toEqual([]);
});
