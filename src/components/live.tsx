"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { browserDb } from "@/lib/supabase/client";

/**
 * Refreshes the server-rendered page when a watched table changes. A refresh keeps what is
 * being typed, because form fields hold their own text.
 */
export function Live({ table, filter }: { table: "notifications" | "application_messages" | "team_messages"; filter: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = browserDb();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => router.refresh(), 150); };
    const channel = supabase.channel(`${table}:${filter}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table, filter }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table, filter }, refresh)
      .on("postgres_changes", { event: "DELETE", schema: "public", table }, refresh);
    let gone = false;
    supabase.realtime.setAuth().then(() => { if (!gone) channel.subscribe(); });
    const wake = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", wake);
    return () => { gone = true; clearTimeout(timer); document.removeEventListener("visibilitychange", wake); supabase.removeChannel(channel); };
  }, [table, filter, router]);
  return null;
}
