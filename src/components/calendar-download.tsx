"use client";

import { CalendarPlus } from "lucide-react";
import { calendarFile, type CalendarEntry } from "@/lib/calendar";
import { useT } from "./i18n";

export function CalendarDownload({ entry }: { entry: CalendarEntry }) {
  const { t } = useT();
  function download() {
    const file = new Blob([calendarFile(entry, window.location.origin)], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.download = "infellas-" + entry.id + ".ics";
    link.href = URL.createObjectURL(file);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  return (
    <button type="button" className="btn" onClick={download}>
      <CalendarPlus size={17} aria-hidden="true" />
      {t("Takvime ekle", "Add to calendar")}<span className="text-xs opacity-75">.ics</span>
    </button>
  );
}
