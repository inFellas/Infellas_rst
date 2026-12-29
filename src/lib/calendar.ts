export type CalendarEntry = {
  id: string;
  title: string;
  path: string;
  location?: string;
} & ({ day: string } | { instant: string });

const stamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const escapeText = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");

// RFC 5545 counts octets, not JS code units. Never split a UTF-8 character.
function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0, result = "";
  for (const char of line) {
    const length = encoder.encode(char).length;
    if (bytes + length > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += char;
    bytes += length;
  }
  return result;
}

export function calendarFile(entry: CalendarEntry, origin: string, now = new Date()) {
  const url = new URL(entry.path, origin);
  const start = "day" in entry
    ? "DTSTART;VALUE=DATE:" + entry.day.replaceAll("-", "")
    : "DTSTART:" + stamp(new Date(entry.instant));
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Infellas//Calendar//EN",
    "BEGIN:VEVENT", "UID:" + escapeText(entry.id) + "@" + url.hostname,
    "DTSTAMP:" + stamp(now), start, "SUMMARY:" + escapeText(entry.title),
    ...(entry.location ? ["LOCATION:" + escapeText(entry.location)] : []),
    "URL:" + url.href, "END:VEVENT", "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
