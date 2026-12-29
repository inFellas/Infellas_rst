import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./supabase/server";
import type { Lang } from "./lang";

/**
 * The sign-in in the cookies, not yet checked by anyone. It only says which rows to ask for:
 * the database checks the token itself, and getViewer() checks that the session is still open.
 */
const signIn = cache(async () => {
  const token = (await (await db()).auth.getSession()).data.session?.access_token;
  if (!token) return null;
  try {
    const { sub } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()) as { sub?: string };
    return sub ? { id: sub, token } : null;
  } catch {
    return null;
  }
});

/** The signed-in member. The auth server is asked every time, so sessions closed elsewhere stop working at once. */
export const getViewer = cache(async () => {
  const mine = await signIn();
  if (!mine) return null;
  const supabase = await db();
  const [{ data }, { data: p }] = await Promise.all([
    supabase.auth.getUser(mine.token),
    supabase
      .from("profiles")
      .select("id, username, full_name, avatar_path, seeking_team, user_settings(lang, muted), admins(user_id), blocked_members!blocked_members_user_id_fkey(user_id)")
      .eq("id", mine.id)
      .maybeSingle(),
  ]);
  if (!p || data.user?.id !== p.id) return null;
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

/** What the bell in the header shows. Asked for at the same time as the member, not after. */
export const getNotes = cache(async () => {
  if (!(await signIn())) return { notes: [], unread: 0 };
  const supabase = await db();
  const [notes, unread] = await Promise.all([
    supabase.from("notifications").select("id, kind, url, data, created_at, read_at").order("created_at", { ascending: false }).limit(8),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  return { notes: notes.data ?? [], unread: unread.count ?? 0 };
});

/** Whether this sign-in came from a link in an e-mail within the last hour, as after "I forgot my password". */
export async function cameFromEmail() {
  const { data } = await (await db()).auth.getClaims();
  const since = Date.now() / 1000 - 3600;
  return ((data?.claims.amr ?? []) as { method: string; timestamp: number }[])
    .some((x) => typeof x === "object" && ["otp", "recovery", "magiclink"].includes(x.method) && x.timestamp > since);
}

export const signInPath = (back: string) => `/giris/?sonra=${encodeURIComponent(back)}`;

export async function requireViewer(back: string): Promise<Viewer> {
  return (await getViewer()) ?? redirect(signInPath(back));
}
