import { NextResponse, type NextRequest } from "next/server";
import { uuid } from "@/lib/action";
import { REPLIES_PER_PAGE } from "@/lib/options";
import { db } from "@/lib/supabase/server";

/** Permanent address of a reply: finds the page it is on now. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await db();
  const { data } = uuid(id) ? await s.from("replies").select("no, topic_id, topic:topics!replies_topic_id_fkey(slug)").eq("id", id).maybeSingle() : { data: null };
  if (!data?.topic) return NextResponse.redirect(new URL("/forum/", request.nextUrl.origin));
  const { count } = await s.from("replies").select("id", { count: "exact", head: true }).eq("topic_id", data.topic_id).lte("no", data.no);
  const page = Math.ceil((count ?? 1) / REPLIES_PER_PAGE);
  return NextResponse.redirect(new URL(`/forum/konu/${data.topic.slug}/${page > 1 ? `?sayfa=${page}` : ""}#ileti-${data.no}`, request.nextUrl.origin));
}
