import type { NextRequest } from "next/server";
import { safePath } from "@/lib/format";
import { redirectTo } from "@/lib/redirect";
import { db } from "@/lib/supabase/server";

/** Google, GitHub and the default Supabase e-mail links return here with a one-time code. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const next = safePath(q.get("sonra"));
  const code = q.get("code");
  if (code) {
    const { error } = await (await db()).auth.exchangeCodeForSession(code);
    return redirectTo(error ? `/giris/?durum=baglanti&sonra=${encodeURIComponent(next)}` : next);
  }
  const why = `${q.get("error_code")} ${q.get("error_description")}`.toLowerCase();
  if (why.includes("unverified") || why.includes("not_verified") || why.includes("provider_email_needs_verification")) return redirectTo("/giris/?durum=eposta");
  if (q.get("message")) return redirectTo(next); // First half of a two-step e-mail change.
  return redirectTo(`/giris/?durum=${q.get("error_code") === "otp_expired" ? "baglanti" : "hata"}`);
}
