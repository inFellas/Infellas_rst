import type { Metadata } from "next";
import { ForgotPassword } from "@/components/auth";
import { getT } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Şifreni sıfırla", "Reset your password"), robots: { index: false } };
}

export default function Page() {
  return <ForgotPassword />;
}
