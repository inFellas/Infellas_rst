import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordChange } from "@/components/auth";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { cameFromEmail, getViewer } from "@/lib/viewer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Yeni şifre", "New password"), robots: { index: false } };
}

export default async function Page() {
  if (!(await getViewer())) redirect("/sifre-sifirla/");
  const [{ t }, reset] = await Promise.all([getT(), cameFromEmail()]);
  // Somebody who finds an open browser must not be able to set a new password from this address.
  const ask = !reset && !!(await (await db()).rpc("has_password")).data;
  return (
    <>
      <h1 className="mb-5">{t("Yeni şifreni belirle", "Choose a new password")}</h1>
      <PasswordChange ask={ask} to="/" />
    </>
  );
}
