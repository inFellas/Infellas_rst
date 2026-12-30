// Idea Studio: the draft survives a reload, can be downloaded, rehearsed and deleted.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test, { after } from "node:test";
import { BASE as baseURL, launch } from "./setup.mjs";

const browser = await launch();
after(() => browser.close());

for (const [locale, width] of [["tr-TR", 320], ["en-US", 1280]]) test(`idea studio, ${locale}, ${width} px`, async () => {
  const page = await browser.newPage({ baseURL, locale, viewport:{ width, height:820 }, reducedMotion:"reduce" });
  if (locale === "tr-TR") await page.context().addCookies([{ name: "lang", value: "tr", url: baseURL }]);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/fikir-atolyesi/");
  const main = page.locator("main");
  const fields = main.locator("input, textarea");
  const draft = ["Kampüs", "Paylaşımlı bisiklet", "Öğrenciler", "Uzaklık", "Ortak bisiklet"];
  for (const [i,value] of draft.entries()) await fields.nth(i).fill(value);
  assert.ok(await main.locator('a[href="/startuplar/yeni/"]').isVisible());
  await page.reload();
  await main.locator("input:enabled").waitFor();
  assert.deepEqual(await fields.evaluateAll(items=>items.map(item=>item.value)),draft);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const [file] = await Promise.all([page.waitForEvent("download"),main.getByRole("button",{name:/Metni indir|Download text/}).click()]);
  const contents = await readFile(await file.path(),"utf8");
  for (const value of draft) assert.ok(contents.includes(value));
  await main.getByRole("button",{name:/prova|rehearsal/}).click();
  const rehearsal = page.getByRole("dialog");
  await rehearsal.getByRole("button",{name:/^Başlat$|^Start$/}).click();
  await rehearsal.getByText("0:59",{exact:true}).waitFor();
  await rehearsal.getByRole("button",{name:/^Duraklat$|^Pause$/}).click();
  await page.keyboard.press("ArrowRight");
  assert.equal(await rehearsal.getByText("Öğrenciler",{exact:true}).count(),1);
  await rehearsal.getByRole("button",{name:/Sıfırla|Reset/}).click();
  assert.equal(await rehearsal.getByRole("timer").innerText(),"1:00");
  await page.keyboard.press("Escape");
  const clear = main.getByRole("button",{name:/Taslağı temizle|Clear draft/});
  await clear.click();
  await page.keyboard.press("Escape");
  assert.equal(await fields.first().inputValue(),draft[0]);
  await clear.click();
  await page.getByRole("dialog").getByRole("button",{name:/^Sil$|^Delete$/}).click();
  await page.reload();
  await main.locator("input:enabled").waitFor();
  assert.equal(await fields.first().inputValue(),"");
  assert.deepEqual(errors,[]);
  await page.close();
});
