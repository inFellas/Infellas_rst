// Run with a local dev server and Playwright Chromium. Set CHROMIUM_PATH for a custom browser.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const baseURL = "http://127.0.0.1:3000";
  for (const locale of ["tr-TR", "en-US"]) {
    const page = await browser.newPage({ baseURL, locale });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const trigger = page.locator("button[aria-keyshortcuts]");
    await trigger.waitFor();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      assert(await page.locator("header .wrap").evaluate(el => el.scrollWidth <= el.clientWidth), locale + " header " + width);
    }
    await page.setViewportSize({width: locale === "tr-TR" ? 390 : 1280, height: 800});
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({state:"hidden"});
    await page.keyboard.press("Control+k");
    const term = "Çevre & AI";
    await dialog.locator("input").fill(term);
    await dialog.locator('a[href*="ara="]').first().waitFor();
    const routes = await dialog.locator("a").evaluateAll(links => links.map(link => link.getAttribute("href")));
    assert.deepEqual(routes, ["firsatlar","startuplar","ekip","etkinlikler","forum/konular"].map(route => "/" + route + "/?" + new URLSearchParams({ara:term})));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/startuplar/**");
    assert.equal(await page.locator("input[name=ara]").inputValue(), term);
    const tr = locale === "tr-TR";
    await page.getByRole("button",{name:tr?"Aramayı kaydet":"Save search",exact:true}).click();
    await page.getByRole("button",{name:tr?"Arama kayıtlı":"Search saved",exact:true}).waitFor();
    await page.goto("/",{waitUntil:"domcontentloaded"});
    const saved = page.getByRole("region",{name:tr?"Kayıtlı aramalar":"Saved searches"});
    assert.equal(await saved.getByRole("link").getAttribute("href"), routes[1]);
    await saved.getByRole("link").click();
    await page.waitForURL("**/startuplar/**");
    await page.locator("summary").filter({hasText:tr?"Kayıtlı aramalar":"Saved searches"}).click();
    await saved.locator("li button").click();
    assert.equal(await saved.locator("li").count(),0);
    assert.deepEqual(errors, []);
    console.log(locale, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
