import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordChange } from "@/components/auth";
import { getT } from "@/lib/i18n";
import { getViewer } from "@/lib/viewer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Yeni şifre", "New password"), robots: { index: false } };
}

export default async function Page() {
  if (!(await getViewer())) redirect("/sifre-sifirla/");
  const { t } = await getT();
  return (
    <>
      <h1 className="mb-5">{t("Yeni şifreni belirle", "Choose a new password")}</h1>
      <PasswordChange ask={false} to="/" />
    </>
  );
}
