import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignIn } from "@/components/auth";
import { one, type Query } from "@/components/ui";
import { safePath } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { enabledProviders } from "@/lib/providers";
import { getViewer } from "@/lib/viewer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Giriş yap", "Sign in"), robots: { index: false } };
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  const next = safePath(q.sonra);
  if (await getViewer()) redirect(next);
  const { t } = await getT();
  const notices: Record<string, string> = {
    baglanti: t("Bağlantı bu tarayıcıda tamamlanamadı. Adresin doğrulanmış olabilir, giriş yapmayı dene.", "The link could not be completed in this browser. Your address may be confirmed already; try signing in."),
    eposta: t("Bu hizmetteki e-posta adresin doğrulanmamış. Önce orada doğrula, sonra yeniden dene.", "Your e-mail address at that service is not verified. Verify it there first, then try again."),
    hata: t("Giriş tamamlanamadı. Yeniden dene.", "Sign-in did not complete. Try again."),
  };
  return <SignIn next={next} providers={await enabledProviders()} notice={notices[one(q, "durum")]} />;
}
