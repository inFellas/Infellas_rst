"use client";
import { useEffect, useRef, useState } from "react";
import { Bold, Code, ImagePlus, Italic, Link2, List, ListOrdered, Quote } from "lucide-react";
import { imageUrl } from "@/lib/format";
import { browserDb } from "@/lib/supabase/client";
import { useT } from "./i18n";
import { uploadImage, useImageError } from "./image-input";
import { Markdown } from "./markdown";

const MAX = 5000;

/** Formatted-text box with preview, pictures, @mention suggestions and a draft kept on this device. */
export function Editor({ name = "body", label, userId, value = "", draftKey, listenQuotes, rows = 8 }: {
  name?: string; label: string; userId: string; value?: string; draftKey?: string; listenQuotes?: boolean; rows?: number;
}) {
  const { t } = useT();
  const explain = useImageError();
  const [body, setBody] = useState(value);
  const [preview, setPreview] = useState(false);
  const [note, setNote] = useState("");
  const [people, setPeople] = useState<{ username: string; full_name: string }[]>([]);
  const box = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = `ed-${draftKey ?? name}`;

  useEffect(() => {
    if (!draftKey) return;
    const saved = localStorage.getItem(`draft:${draftKey}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft exists only in the browser
    if (saved && !value) { setBody(saved); setNote(t("Yarım kalan yazın geri yüklendi.", "Your unfinished text was restored.")); }
    const form = root.current?.closest("form");
    const clear = () => { setBody(""); setPreview(false); setNote(""); localStorage.removeItem(`draft:${draftKey}`); };
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, [draftKey, value, t]);
  useEffect(() => {
    if (!draftKey) return;
    if (body && body !== value) localStorage.setItem(`draft:${draftKey}`, body); else if (!body) localStorage.removeItem(`draft:${draftKey}`);
  }, [body, draftKey, value]);

  useEffect(() => {
    if (!listenQuotes) return;
    const on = (e: Event) => {
      const { username, text } = (e as CustomEvent<{ username: string | null; text: string }>).detail;
      const quoted = text.split("\n").filter((l) => !l.startsWith(">")).join("\n").trim().slice(0, 600);
      setPreview(false);
      setBody((b) => `${b.trimEnd()}${b.trim() ? "\n\n" : ""}${quoted.split("\n").map((l) => `> ${l}`).join("\n")}\n\n${username ? `@${username} ` : ""}`.slice(0, MAX));
      requestAnimationFrame(() => { box.current?.focus(); box.current?.setSelectionRange(MAX, MAX); box.current?.scrollIntoView({ block: "center" }); });
    };
    window.addEventListener("infellas:quote", on);
    return () => window.removeEventListener("infellas:quote", on);
  }, [listenQuotes]);

  useEffect(() => {
    const el = box.current;
    const typed = el && document.activeElement === el ? /(?:^|\s)@([a-z0-9-]{2,30})$/.exec(body.slice(0, el.selectionStart))?.[1] : null;
    const timer = setTimeout(async () => {
      if (!typed) return setPeople([]);
      const { data } = await browserDb().from("profiles").select("username, full_name").ilike("username", `${typed}%`).limit(5);
      setPeople((data ?? []).filter((p) => p.username !== typed));
    }, 200);
    return () => clearTimeout(timer);
  }, [body]);

  const put = (before: string, after = "", fallback = "") => {
    const el = box.current!;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    const picked = body.slice(a, b) || fallback;
    setBody((body.slice(0, a) + before + picked + after + body.slice(b)).slice(0, MAX));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + picked.length); });
  };
  const lines = (mark: (i: number) => string) => {
    const el = box.current!;
    const a = body.lastIndexOf("\n", el.selectionStart - 1) + 1, b = el.selectionEnd;
    const next = body.slice(a, b).split("\n").map((l, i) => mark(i) + l).join("\n");
    setBody((body.slice(0, a) + next + body.slice(b)).slice(0, MAX));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + next.length, a + next.length); });
  };
  const tools = [
    [Bold, t("Kalın", "Bold"), "bold"], [Italic, t("Eğik", "Italic"), "italic"], [Link2, t("Bağlantı", "Link"), "link"], [Quote, t("Alıntı", "Quote"), "quote"],
    [List, t("Liste", "List"), "list"], [ListOrdered, t("Numaralı liste", "Numbered list"), "numbers"], [Code, t("Kod", "Code"), "code"],
  ] as const;
  const format = (kind: (typeof tools)[number][2]) => {
    if (kind === "bold") put("**", "**", t("kalın", "bold"));
    else if (kind === "italic") put("*", "*", t("eğik", "italic"));
    else if (kind === "link") put("[", "](https://)", t("bağlantı yazısı", "link text"));
    else if (kind === "quote") lines(() => "> ");
    else if (kind === "list") lines(() => "- ");
    else if (kind === "numbers") lines((i) => `${i + 1}. `);
    else if (body.slice(box.current!.selectionStart, box.current!.selectionEnd).includes("\n")) put("```\n", "\n```");
    else put("`", "`", t("kod", "code"));
  };

  return (
    <div ref={root}>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="rounded-lg border border-line-2 focus-within:border-accent focus-within:outline-2 focus-within:outline-accent/30">
        <div role="toolbar" aria-label={t("Biçim", "Formatting")} className="flex flex-wrap items-center gap-0.5 border-b border-line px-1.5 py-1">
          {tools.map(([Icon, title, kind]) => <button key={title} type="button" className="icon-btn size-9" title={title} aria-label={title} disabled={preview} onClick={() => format(kind)}><Icon size={17} /></button>)}
          <label className="icon-btn size-9 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-accent" title={t("Görsel ekle", "Add an image")}>
            <ImagePlus size={17} aria-hidden="true" />
            <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={preview} aria-label={t("Görsel ekle", "Add an image")}
              onChange={async (e) => {
                const input = e.currentTarget, file = input.files?.[0];
                if (!file) return;
                setNote(t("Görsel yükleniyor…", "Uploading the image…"));
                try { const path = await uploadImage(file, userId, 1400); put(`\n![${file.name.replace(/\.\w+$/, "").replace(/[[\]]/g, "")}](${imageUrl(path)})\n`); setNote(""); } catch (err) { setNote(explain(err)); }
                input.value = "";
              }} />
          </label>
          <button type="button" className="btn-text ml-auto px-2" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? t("Yazmaya dön", "Back to writing") : t("Önizle", "Preview")}</button>
        </div>
        {preview && <div className="min-h-40 p-4">{body.trim() ? <Markdown>{body}</Markdown> : <p className="text-ink-3">{t("Henüz bir şey yazmadın.", "Nothing written yet.")}</p>}</div>}
        <textarea ref={box} id={id} name={name} value={body} onChange={(e) => setBody(e.target.value)} required maxLength={MAX} rows={rows} hidden={preview}
          className="block w-full resize-y rounded-b-lg bg-white px-3 py-2.5 outline-none" />
      </div>
      {people.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={t("Bahsetme önerileri", "Mention suggestions")}>
          {people.map((p) => <button key={p.username} type="button" className="btn btn-sm" onClick={() => {
            const el = box.current!, a = el.selectionStart;
            const head = body.slice(0, a).replace(/@[a-z0-9-]*$/, `@${p.username} `);
            setBody(head + body.slice(a)); setPeople([]);
            requestAnimationFrame(() => { el.focus(); el.setSelectionRange(head.length, head.length); });
          }}>@{p.username}</button>)}
        </div>
      )}
      <div className="hint flex justify-between gap-4"><span role="status">{note}</span>{body.length > MAX * 0.8 && <span>{body.length} / {MAX}</span>}</div>
    </div>
  );
}

export function QuoteButton({ username, text, children }: { username: string | null; text: string; children: React.ReactNode }) {
  return <button type="button" className="btn-text" onClick={() => window.dispatchEvent(new CustomEvent("infellas:quote", { detail: { username, text } }))}>{children}</button>;
}

/** Counts one view per tab session and marks the topic as read. */
export function MarkRead({ id }: { id: string }) {
  useEffect(() => {
    const key = `seen:${id}`, first = !sessionStorage.getItem(key);
    sessionStorage.setItem(key, "1");
    browserDb().rpc("view_topic", { p_id: id, p_count: first }).then(() => {});
  });
  return null;
}
