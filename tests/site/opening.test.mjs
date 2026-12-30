// The opening plays on each load from the top, never stands in the way, and is left out for those who ask for less motion.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { BASE as baseURL, launch, until } from "./setup.mjs";

const browser = await launch();
after(() => browser.close());

async function visit(path = "/", options = {}) {
  const page = await browser.newPage({ baseURL, locale: "tr-TR", viewport: { width: 390, height: 844 }, ...options });
  page.faults = [];
  page.on("pageerror", (e) => page.faults.push(e.message));
  await page.goto(path, { waitUntil: "domcontentloaded" });
  return page;
}
const film = (page) => page.locator(".opening");
const over = (page) => until(async () => (await film(page).count()) === 0, "the opening ends");
const shown = (page, selector) => page.locator(selector).first().evaluate((e) => Number(getComputedStyle(e).opacity) === 1);

test("plays on a load from the top and is left out on a reload from further down", async () => {
  const page = await visit();
  assert.equal(await film(page).count(), 1);
  assert.equal(await shown(page, ".hero h1"), false);
  await over(page);
  await until(() => shown(page, ".hero h1"), "the title");
  await page.reload();
  assert.equal(await film(page).count(), 1);
  await over(page);
  await page.evaluate(() => scrollTo(0, 600));
  await until(() => page.evaluate(() => document.cookie.includes("acilis-atla")), "the scroll to be noted");
  await page.reload();
  assert.equal(await film(page).count(), 0);
  await page.goto("/?acilis=1");
  assert.equal(await film(page).count(), 1);
  assert.deepEqual(page.faults, []);
  await page.close();
});

test("a press or a key ends it, and presses nothing underneath", async () => {
  const page = await visit();
  const button = await page.locator(".hero a").first().boundingBox();
  await page.locator(".opening[data-ready]").waitFor({ state: "attached" });
  await page.mouse.click(button.x + 20, button.y + 20);
  await over(page);
  assert.equal(new URL(page.url()).pathname, "/");
  await page.goto("/?acilis=1");
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  await over(page);
  assert.deepEqual(page.faults, []);
  await page.close();
});

test("not for those who prefer less motion", async () => {
  const page = await visit("/", { reducedMotion: "reduce" });
  assert.equal(await film(page).isVisible(), false);
  assert.equal(await shown(page, ".hero h1"), true);
  await over(page);
  await page.close();
});

test("not when the home page is reached from another page", async () => {
  const page = await visit("/gizlilik/");
  await page.waitForLoadState("networkidle");
  await page.locator('header a[href="/"]').first().click();
  await page.waitForURL(`${baseURL}/`);
  await page.locator(".hero h1").waitFor();
  assert.equal(await film(page).count(), 0);
  await page.close();
});

test("ends without a script too", async () => {
  const page = await visit("/", { javaScriptEnabled: false });
  await page.waitForTimeout(3200);
  assert.equal(await film(page).isVisible(), false);
  await page.locator('.hero a[href="/firsatlar/"]').click({ timeout: 3000 });
  await page.waitForURL("**/firsatlar/");
  await page.close();
});
