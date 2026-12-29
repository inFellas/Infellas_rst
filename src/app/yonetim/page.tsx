import Link from "@/components/link";
import { LoadError } from "@/components/ui";
import { fmtNumber } from "@/lib/format";
import { getT } from "@/lib/i18n";
import { pick, type Label } from "@/lib/lang";
import { APPLICATION_STATUS, FIELDS, STAGES } from "@/lib/options";
import { db } from "@/lib/supabase/server";

type Count = Record<"total" | "d7" | "d7p" | "d30" | "d30p" | "w12" | "w12p", number>;
type Stats = { counts: Record<string, Count>; fields: Record<string, number>; stages: Record<string, number>; outcomes: Record<string, number>; open_reports: number; open_opportunity_reports: number };

const KINDS: [string, Label][] = [
  ["members", ["Üye", "Members"]], ["startups", ["Startup", "Startups"]], ["applications", ["Başvuru", "Applications"]], ["comments", ["Yorum", "Comments"]],
  ["topics", ["Forum konusu", "Forum topics"]], ["replies", ["Forum yanıtı", "Forum replies"]], ["events", ["Etkinlik", "Events"]],
];

async function Period({ now, before }: { now: number; before: number }) {
  const { t, lang } = await getT();
  return (
    <td className="px-3 py-3 text-right"><span className="font-semibold">{fmtNumber(now, lang)}</span><span className="meta block">{t(`önceki ${fmtNumber(before, lang)}`, `before ${fmtNumber(before, lang)}`)}</span></td>
  );
}

async function Bars({ title, from, values }: { title: string; from: Record<string, Label>; values: Record<string, number> }) {
  const { t, lang } = await getT();
  const n = (v: number) => fmtNumber(v, lang);
  const max = Math.max(1, ...Object.values(values)), sum = Object.values(values).reduce((a, b) => a + b, 0);
  return (
    <section>
      <h2 className="mb-3">{title}</h2>
      {sum ? (
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
          {Object.entries(from).map(([k, label]) => (
            <div key={k} className="contents">
              <dt className="text-[0.92rem] text-ink-2">{pick(label, lang)}</dt>
              <dd className="flex items-center gap-2" title={`${pick(label, lang)}: ${n(values[k] ?? 0)} (${Math.round(((values[k] ?? 0) / sum) * 100)}%)`}>
                <span aria-hidden="true" className="h-3.5 rounded-r bg-accent" style={{ width: `${((values[k] ?? 0) / max) * 80}%` }} />
                <span className="text-[0.92rem]">{n(values[k] ?? 0)}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : <p className="text-ink-2">{t("Henüz kayıt yok.", "No records yet.")}</p>}
    </section>
  );
}

export default async function Page() {
  const [{ t, lang }, s] = await Promise.all([getT(), db()]);
  const { data, error } = await s.rpc("admin_stats");
  if (error) return <LoadError />;
  const x = data as unknown as Stats;
  const n = (v: number) => fmtNumber(v, lang);
  return (
    <div className="space-y-12">
      {(x.open_reports > 0 || x.open_opportunity_reports > 0) && (
        <p className="notice bg-warn-wash text-warn">
          {x.open_reports > 0 && <Link className="mr-5 font-semibold underline" href="/yonetim/sikayetler/">{t(`${n(x.open_reports)} şikâyet inceleme bekliyor`, `${n(x.open_reports)} reports are waiting`)}</Link>}
          {x.open_opportunity_reports > 0 && <Link className="font-semibold underline" href="/yonetim/firsatlar/#bildirimler">{t(`${n(x.open_opportunity_reports)} "Bilgi yanlış" bildirimi bekliyor`, `${n(x.open_opportunity_reports)} wrong-information notes are waiting`)}</Link>}
        </p>
      )}
      <section>
        <h2 className="mb-3">{t("Toplamlar ve yeni kayıtlar", "Totals and new records")}</h2>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("Toplamlar ve yeni kayıtlar", "Totals and new records")}><table className="w-full min-w-[38rem]">
          <thead className="border-b border-line text-[0.88rem] text-ink-2"><tr><th className="py-2 text-left font-medium" scope="col"><span className="sr-only">{t("Tür", "Kind")}</span></th>{[t("Toplam", "Total"), t("Son 7 gün", "Last 7 days"), t("Son 30 gün", "Last 30 days"), t("Son 12 hafta", "Last 12 weeks")].map((h) => <th key={h} scope="col" className="px-3 py-2 text-right font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line border-b border-line">{KINDS.map(([k, label]) => { const c = x.counts[k]; return <tr key={k}><th scope="row" className="py-3 text-left font-medium">{pick(label, lang)}</th><td className="px-3 py-3 text-right text-lg font-semibold">{n(c.total)}</td><Period now={c.d7} before={c.d7p} /><Period now={c.d30} before={c.d30p} /><Period now={c.w12} before={c.w12p} /></tr>; })}</tbody>
        </table></div>
        <p className="hint">{t("\"Önceki\", aynı uzunluktaki bir önceki dönemdir.", "\"Before\" is the previous period of the same length.")}</p>
      </section>
      <div className="grid gap-12 lg:grid-cols-3">
        <Bars title={t("Startup alanları", "Startup fields")} from={FIELDS} values={x.fields} />
        <Bars title={t("Startup aşamaları", "Startup stages")} from={STAGES} values={x.stages} />
        <Bars title={t("Başvuru sonuçları", "Application outcomes")} from={APPLICATION_STATUS} values={x.outcomes} />
      </div>
    </div>
  );
}
