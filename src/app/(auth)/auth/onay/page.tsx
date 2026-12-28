import { redirect } from "next/navigation";
import { ConfirmLink } from "@/components/auth";
import { one, type Query } from "@/components/ui";
import { safePath } from "@/lib/format";

/** The template passes on the full return address given at sign-up; keep only our own path from it. */
const back = (v: string) => { try { return safePath(new URL(v).searchParams.get("sonra")); } catch { return safePath(v); } };

export const metadata = { robots: { index: false }, referrer: "no-referrer" as const };

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const token = one(q, "token_hash"), type = one(q, "type");
  if (!token || !["email", "recovery", "email_change"].includes(type)) redirect("/giris/?durum=hata");
  return <ConfirmLink token={token} type={type} next={type === "recovery" ? "/sifre-sifirla/yeni/" : type === "email_change" ? "/ayarlar/" : back(one(q, "sonra"))} />;
}
