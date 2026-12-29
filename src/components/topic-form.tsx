"use client";
import Link from "@/components/link";
import { useEffect, useState } from "react";
import { saveTopic } from "@/app/actions/forum";
import { TOPIC_KINDS } from "@/lib/options";
import { pick } from "@/lib/lang";
import { laterDb } from "@/lib/supabase/later";
import { Editor } from "./editor";
import { ActionForm } from "./form";
import { useT } from "./i18n";

type Group = { name: string; boards: { id: string; name: string }[] };

export function TopicForm({ userId, groups, forumId, topic }: {
  userId: string; groups: Group[]; forumId?: string; topic?: { id: string; title: string; body: string; kind: string; tags: string[] };
}) {
  const { t, lang } = useT();
  const [title, setTitle] = useState(topic?.title ?? "");
  const [similar, setSimilar] = useState<{ slug: string; title: string; solved: boolean }[]>([]);
  useEffect(() => {
    if (topic) return;
    const timer = setTimeout(async () => {
      if (title.trim().length < 8) return setSimilar([]);
      const { data } = await (await laterDb()).rpc("search_topics", { q: title }).select("slug, title, solved").limit(4);
      setSimilar(data ?? []);
    }, 450);
    return () => clearTimeout(timer);
  }, [title, topic]);
  return (
    <ActionForm action={saveTopic.bind(null, topic?.id ?? null)} className="max-w-[52rem] space-y-5" onDone={() => { if (!topic) localStorage.removeItem("draft:topic"); }}>
      {!topic && (
        <div>
          <label className="label" htmlFor="forum_id">{t("Bölüm", "Board")}</label>
          <select id="forum_id" name="forum_id" className="field" required defaultValue={forumId ?? ""}>
            <option value="">{t("Seç", "Choose")}</option>
            {groups.map((g) => <optgroup key={g.name} label={g.name}>{g.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>)}
          </select>
        </div>
      )}
      <fieldset>
        <legend className="label">{t("Tür", "Type")}</legend>
        <div className="flex gap-6">{Object.entries(TOPIC_KINDS).map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="radio" name="kind" value={k} required defaultChecked={(topic?.kind ?? "soru") === k} className="size-4.5 accent-accent" />{pick(l, lang)}</label>)}</div>
      </fieldset>
      <div>
        <label className="label" htmlFor="title">{t("Başlık", "Title")}</label>
        <input id="title" name="title" className="field" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        <div role="status">
          {similar.length > 0 && <div className="mt-2 rounded-lg bg-wash px-4 py-3 text-[0.92rem]"><p className="font-medium">{t("Benzer konular var. Yanıtın burada olabilir:", "Similar topics exist. Your answer may be here:")}</p><ul className="mt-1 space-y-0.5">{similar.map((x) => <li key={x.slug}><Link className="link" target="_blank" href={`/forum/konu/${x.slug}/`}>{x.title}</Link>{x.solved && ` (${t("çözüldü", "solved")})`}</li>)}</ul></div>}
        </div>
      </div>
      <Editor label={t("Açıklama", "Text")} userId={userId} value={topic?.body} draftKey={topic ? undefined : "topic"} rows={11} />
      <div>
        <label className="label" htmlFor="tags">{t("Etiketler", "Tags")} <span className="font-normal text-ink-3">({t("isteğe bağlı", "optional")})</span></label>
        <input id="tags" name="tags" className="field" maxLength={220} defaultValue={topic?.tags.join(", ")} aria-describedby="tags-hint" />
        <p id="tags-hint" className="hint">{t("En fazla 5 etiket, virgülle ayır", "Up to 5 tags, separated by commas")}</p>
      </div>
      <button className="btn btn-primary">{topic ? t("Kaydet", "Save") : t("Konuyu aç", "Post topic")}</button>
    </ActionForm>
  );
}
