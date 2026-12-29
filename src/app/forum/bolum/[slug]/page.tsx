import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { TopicList } from "@/components/topic-list";
import { Band } from "@/components/art/art";
import type { Query } from "@/components/ui";
import { forumArt } from "@/lib/art";
import { getT } from "@/lib/i18n";
import { db } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> };
const load = cache(async (slug: string) => {
  const { data } = await (await db()).from("forums").select("id, parent_id, slug, name_tr, name_en, about_tr, about_en, staff_only, sort").order("sort");
  const at = data?.find((f) => f.slug === slug);
  return at && { at, parent: data!.find((f) => f.id === at.parent_id), children: data!.filter((f) => f.parent_id === (at.parent_id ?? at.id)) };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [f, { lang }] = [await load((await params).slug), await getT()];
  return f ? { title: `${lang === "tr" ? f.at.name_tr : f.at.name_en}, Forum`, description: (lang === "tr" ? f.at.about_tr : f.at.about_en) || undefined } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const f = await load((await params).slug);
  if (!f) notFound();
  const { t, lang } = await getT();
  const name = (x: { name_tr: string; name_en: string }) => (lang === "tr" ? x.name_tr : x.name_en);
  return (
    <>
      <Band art={forumArt((f.parent ?? f.at).slug)} seed={f.at.slug} title={name(f.at)} about={lang === "tr" ? f.at.about_tr : f.at.about_en}
        above={<nav aria-label={t("Konum", "Breadcrumb")} className="mb-3 text-[0.92rem] font-medium text-white/85"><Link className="hover:underline" href="/forum/">Forum</Link>{f.parent && <> / <Link className="hover:underline" href={`/forum/bolum/${f.parent.slug}/`}>{name(f.parent)}</Link></>}</nav>}
        action={!f.at.staff_only && <Link className="btn btn-light" href={`/forum/yeni/${f.parent ? `?bolum=${f.at.slug}` : ""}`}>{t("Konu aç", "New topic")}</Link>} />
      <div className="wrap pt-8">
      <nav aria-label={t("Alt bölümler", "Boards")} className="mb-6 flex flex-wrap gap-2">
        {f.children.map((c) => <Link key={c.id} href={`/forum/bolum/${c.slug}/`} aria-current={c.id === f.at.id ? "page" : undefined} className={`btn btn-sm ${c.id === f.at.id ? "btn-on" : ""}`}>{name(c)}</Link>)}
      </nav>
      <TopicList query={await searchParams} forumIds={f.parent ? [f.at.id] : f.children.map((c) => c.id)} />
      </div>
    </>
  );
}
