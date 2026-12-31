// Shared by the browser tests. They need the local database and the site: `npm run db:start`, `npm run build`, `npm start`.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

export const BASE = process.env.SITE ?? "http://localhost:3000";
const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres", MAIL = "http://127.0.0.1:54324/api/v1";
assert.match(BASE, /^http:\/\/(localhost|127\.0\.0\.1):/, "These tests write to the site, so they only run against a local one");

const chrome = [process.env.CHROMIUM_PATH, "/usr/bin/google-chrome", "/opt/pw-browsers/chromium"].find((p) => p && existsSync(p));
export const launch = () => chromium.launch({ executablePath: chrome, args: ["--no-sandbox"] });

export const sql = (q) => execFileSync("psql", [DB, "-qAtc", q]).toString().trim();

/** Waits until `check` gives something truthy. */
export async function until(check, what) {
  for (let i = 0; i < 60; i++) {
    const x = await check();
    if (x) return x;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Still waiting: ${what}`);
}

/** The link in the newest mail sent to exactly this address. */
export const mailLink = (to, subject = /./) => until(async () => {
  const { messages } = await (await fetch(`${MAIL}/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json();
  const found = messages?.find((m) => subject.test(m.Subject) && m.To.some((x) => x.Address === to));
  if (!found) return null;
  const { HTML } = await (await fetch(`${MAIL}/message/${found.ID}`)).json();
  return /href="([^"]+)"/.exec(HTML)[1].replaceAll("&amp;", "&");
}, `a mail to ${to}`);

/** A browser of their own for one person. Script errors and refused scripts are collected in `page.faults`. */
export async function person(browser, options = {}) {
  const context = await browser.newContext({ baseURL: BASE, locale: "tr-TR", viewport: { width: 1280, height: 860 }, ...options });
  // The site starts in Turkish. Saving each person's choice keeps the language tied to their locale.
  await context.addCookies([{ name: "lang", value: (options.locale ?? "tr-TR").slice(0, 2), url: BASE }]);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.faults = [];
  page.on("pageerror", (e) => page.faults.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && page.faults.push(`${page.url()} ${m.text()}`));
  page.open = async (path) => {
    const answer = await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => {});
    return answer;
  };
  page.main = page.locator("main");
  page.see = (text) => page.main.getByText(text).filter({ visible: true }).first().waitFor();
  page.button = (name) => page.main.getByRole("button", { name });
  page.send = () => page.main.locator("form .btn-primary").last().click();
  page.agree = () => page.locator("dialog[open]").locator(".btn-danger, .btn-primary").first().click();
  return page;
}
