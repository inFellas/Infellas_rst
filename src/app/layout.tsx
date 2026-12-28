import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import Link from "next/link";
import { Header } from "@/components/header";
import { LangProvider } from "@/components/i18n";
import { Live } from "@/components/live";
import { Mark } from "@/components/logo";
import { Avatar } from "@/components/ui";
import { siteUrl } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import "./globals.css";

const font = Instrument_Sans({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-instrument", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getT();
  const description = t(
    "Öğrenci kurucular için yarışma ve destekler, startup tanıtımı, ekip bulma, forum ve ortak çalışma alanı.",
    "Competitions and grants, startup pages, team finding, a forum and a shared workspace for student founders.",
  );
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `Infellas: ${t("fırsatlar, ekip ve çalışma alanı", "opportunities, teams and workspace")}`, template: "%s | Infellas" },
    description,
    openGraph: { siteName: "Infellas", type: "website", locale: lang === "tr" ? "tr_TR" : "en_US" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [viewer, { lang, t }] = await Promise.all([getViewer(), getT()]);
  const supabase = await db();
  const [notes, unread] = viewer
    ? await Promise.all([
        supabase.from("notifications").select("id, kind, url, data, created_at, read_at").order("created_at", { ascending: false }).limit(8).then((r) => r.data ?? []),
        supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null).then((r) => r.count ?? 0),
      ])
    : [[], 0];

  return (
    <html lang={lang} className={font.variable}>
      <body className="flex min-h-dvh flex-col">
        <LangProvider lang={lang}>
          <a href="#icerik" className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{t("İçeriğe geç", "Skip to content")}</a>
          <Header viewer={viewer && { username: viewer.username, full_name: viewer.full_name, isAdmin: viewer.isAdmin }}
            notes={notes} unread={unread} avatar={viewer && <Avatar person={viewer} size={34} />} />
          {viewer && <Live table="notifications" filter={`user_id=eq.${viewer.id}`} />}
          {viewer?.isBlocked && (
            <p role="status" className="bg-warn-wash px-4 py-2.5 text-center text-[0.92rem] text-warn">
              {t("Hesabın engellendi. Siteyi okuyabilir, kendi içeriğini ve hesabını silebilirsin.", "Your account is blocked. You can read the site and delete your own content and account.")}
            </p>
          )}
          <main id="icerik" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <footer className="mt-20 border-t border-line">
            <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-3 py-8 text-[0.9rem] text-ink-2">
              <Mark className="h-6 text-ink" />
              <Link className="hover:underline" href="/firsatlar/">{t("Fırsatlar", "Opportunities")}</Link>
              <Link className="hover:underline" href="/etkinlikler/">{t("Etkinlikler", "Events")}</Link>
              <Link className="hover:underline" href="/startuplar/">{t("Startup'lar", "Startups")}</Link>
              <Link className="hover:underline" href="/ekip/">{t("Ekip bul", "Find a team")}</Link>
              <Link className="hover:underline" href="/forum/">Forum</Link>
              <Link className="hover:underline sm:ml-auto" href="/gizlilik/">{t("Gizlilik politikası", "Privacy policy")}</Link>
            </div>
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}
