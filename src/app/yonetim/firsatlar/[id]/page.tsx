import Link from "@/components/link";
import { notFound } from "next/navigation";
import { OpportunityForm } from "@/components/opportunity-form";
import { uuid } from "@/lib/action";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = uuid((await params).id);
  const { data: o } = id ? await (await db()).from("opportunities").select("*").eq("id", id).maybeSingle() : { data: null };
  if (!o) notFound();
  const { t } = await getT();
  return <><h2 className="mb-1">{o.name}</h2><p className="mb-5"><Link className="link" href={`/firsatlar/${o.slug}/`}>{t("Sitedeki sayfası", "Page on the site")}</Link></p><OpportunityForm o={o} /></>;
}
