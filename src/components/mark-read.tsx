"use client";
import { useEffect } from "react";
import { viewTopic } from "@/app/actions/forum";

/** Counts one view per tab session and marks the topic as read. */
export function MarkRead({ id, seen }: { id: string; seen: string }) {
  useEffect(() => {
    const key = `seen:${id}`, first = !sessionStorage.getItem(key);
    sessionStorage.setItem(key, "1");
    void viewTopic(id, first);
  }, [id, seen]);
  return null;
}
