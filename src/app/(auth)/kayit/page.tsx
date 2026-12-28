import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUp } from "@/components/auth";
import type { Query } from "@/components/ui";
import { safePath } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { enabledProviders } from "@/lib/providers";
import { getViewer } from "@/lib/viewer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Hesap aç", "Sign up") };
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const next = safePath((await searchParams).sonra);
  if (await getViewer()) redirect(next);
  return <SignUp next={next} providers={await enabledProviders()} />;
}
