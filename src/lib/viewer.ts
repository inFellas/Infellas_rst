import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./supabase/server";
import type { Lang } from "./lang";

/** The signed-in member. getUser() asks the auth server, so sessions closed elsewhere stop working at once. */
export const getViewer = cache(async () => {
  const supabase = await db();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await supabase
    .from("profiles")
    .select("id, username, full_name, avatar_path, seeking_team, user_settings(lang, muted), admins(user_id), blocked_members!blocked_members_user_id_fkey(user_id)")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!p) return null;
  return {
    id: p.id,
    email: data.user.email ?? "",
    username: p.username,
    full_name: p.full_name,
    avatar_path: p.avatar_path,
    seeking_team: p.seeking_team,
    lang: (p.user_settings?.lang ?? null) as Lang | null,
    muted: p.user_settings?.muted ?? [],
    isAdmin: !!p.admins,
    isBlocked: !!p.blocked_members,
  };
});
export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>;

export const signInPath = (back: string) => `/giris/?sonra=${encodeURIComponent(back)}`;

export async function requireViewer(back: string): Promise<Viewer> {
  return (await getViewer()) ?? redirect(signInPath(back));
}
