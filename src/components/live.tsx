"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { laterDb } from "@/lib/supabase/later";

/**
 * Refreshes the server-rendered page when a watched table changes. A refresh keeps what is
 * being typed, because form fields hold their own text.
 */
export function Live({ table, filter }: { table: "notifications" | "application_messages" | "team_messages"; filter: string }) {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, gone = false, leave = () => {};
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => router.refresh(), 150); };
    // The database client is fetched after the page is up, so it never delays the page.
    laterDb().then(async (supabase) => {
      await supabase.realtime.setAuth();
      if (gone) return;
      const channel = supabase.channel(`${table}:${filter}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table, filter }, refresh)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table, filter }, refresh)
        .on("postgres_changes", { event: "DELETE", schema: "public", table }, refresh)
        .subscribe();
      leave = () => { supabase.removeChannel(channel); };
    }).catch(() => {}); // Without it the page still refreshes when its tab is opened again.
    const wake = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", wake);
    return () => { gone = true; clearTimeout(timer); document.removeEventListener("visibilitychange", wake); leave(); };
  }, [table, filter, router]);
  return null;
}
