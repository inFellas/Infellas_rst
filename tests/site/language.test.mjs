// The language button changes the page in place, with a wave only for those who allow motion.
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { BASE, launch } from "./setup.mjs";

const browser = await launch();
after(() => browser.close());

test("language wave", async () => {
  const page = await browser.newPage({ locale: "en-US", viewport: { width: 1366, height: 1024 } });
  await page.context().addCookies([{ name: "lang", value: "en", url: BASE }]);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  // Exercise the non-WebGL path without disabling the language wave.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {value:{saveData:true}});
  });
  await page.goto(BASE + "/");
  const control = page.locator("header button[lang]");
  await page.locator("#kesfet").waitFor();
  for (const lang of ["tr","en"]) {
    await control.click();
    await page.waitForFunction(next => document.documentElement.lang === next &&
      document.getAnimations().some(a => a.effect?.pseudoElement === "::view-transition-new(root)" &&
        a.effect.getKeyframes().some(k => k.clipPath?.startsWith("polygon"))), lang, {timeout:5000});
    await page.waitForFunction(() => !document.documentElement.classList.contains("language-wave"));
    assert.equal(await page.evaluate(() => scrollY), 0);
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  await control.click();
  await page.waitForFunction(() => document.documentElement.lang === "tr");
  assert.equal(await page.locator("html.language-wave").count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
});
