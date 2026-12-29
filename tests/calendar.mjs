import assert from "node:assert/strict";
import test from "node:test";
import { calendarFile } from "../src/lib/calendar.ts";

const base = {id:"demo", title:"İstanbul, yazılım;\nEtkinlik " + "🌊".repeat(40),path:"/etkinlikler/ornek/"};
test("Dates remain all day, even across calendar boundaries", () => {
  const file = calendarFile({...base, day:"2028-02-29"}, "http://localhost:3000");
  assert.ok(file.includes("DTSTART;VALUE=DATE:20280229\r\n"));
  assert.ok(file.endsWith("END:VCALENDAR\r\n"));
});
test("Instants retain the timezone and special characters are escaped and folded", () => {
  const file = calendarFile({...base, instant:"2028-03-01T01:00:00+03:00", location:"A,B"}, "https://example.test");
  assert.ok(file.includes("DTSTART:20280229T220000Z"));
  assert.ok(file.includes("LOCATION:A\\,B"));
  assert.ok(file.includes("URL:https://example.test/etkinlikler/ornek/"));
  assert.ok(file.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  assert.ok(file.replaceAll("\r\n ", "").includes("İstanbul\\, yazılım\\;\\nEtkinlik " + "🌊".repeat(40)));
});
