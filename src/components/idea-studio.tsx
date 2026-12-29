"use client";

import Link from "@/components/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Copy, Download, RotateCcw } from "lucide-react";
import { blankIdea, draftKey, ideaFields, readIdea, type Idea } from "@/lib/idea";
import { useT } from "./i18n";
import { PitchPractice } from "./pitch-practice";
import { Icon3D, wallStyle } from "./art/art";

export function IdeaStudio() {
  const { t } = useT();
  const [idea, setIdea] = useState<Idea>(blankIdea);
  const [ready, setReady] = useState(false);
  const [memoryOnly, setMemoryOnly] = useState(false);
  const [message, setMessage] = useState("");
  const reset = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => { setIdea(readIdea()); setReady(true); });
    return () => cancelAnimationFrame(frame);
  }, []);

  const fields = {
    name: [t("Fikrinin adı", "Idea name"), t("Örn. Kampüs Bisikleti", "e.g. Campus Bikes")],
    tagline: [t("Tek cümleyle fikrin", "Your one-line pitch"), t("Öğrencilerin kampüste bisiklet paylaşmasını sağlıyoruz.", "We help students share bikes on campus.")],
    audience: [t("Kimin için?", "Who is it for?"), t("Dersler arasında uzak binalara yetişen öğrenciler.", "Students with classes on opposite sides of campus.")],
    problem: [t("Bugün ne zor geliyor?", "What is hard today?"), t("İki bina arası 20 dakika, ders arası ise 10 dakika.", "It takes 20 minutes to walk between lectures, but breaks are only 10 minutes.")],
    solution: [t("Nasıl çözeceksin?", "How will you solve it?"), t("Öğrenciler en yakın boş bisikleti haritada bulup ödünç alabilir.", "Students can find and borrow the nearest available bike on a map.")],
  };
  const completed = ideaFields.filter(key => idea[key].trim());
  const text = completed.map(key => fields[key][0] + "\n" + idea[key].trim()).join("\n\n");
  const count = completed.length;
  function update(next: Idea) {
    setIdea(next);
    setMessage("");
    try {
      if (ideaFields.some(k => next[k])) sessionStorage.setItem(draftKey, JSON.stringify(next));
      else sessionStorage.removeItem(draftKey);
      setMemoryOnly(false);
    } catch { setMemoryOnly(true); }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(t("Metin kopyalandı.", "Text copied."));
    } catch { setMessage(t("Kopyalama izni yok. Metni dosya olarak indirebilirsin.", "Clipboard unavailable. Download the text instead.")); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "infellas-idea.txt";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  return (
    <div className="wrap pt-10 sm:pt-16">
      <h1>{t("Fikir Atölyesi", "Idea Studio")}</h1>
      <p className="mt-3 max-w-[60ch] text-lg text-ink-2">{t("Beş kısa yanıtla fikrini anlat. Bu sayfada yazdıkların yayımlanmaz.", "Shape your pitch in five short answers. Nothing you write here is published.")}</p>
      <div className="mt-9 grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0">
          <div className="mb-7 flex items-center gap-4">
            <div className="flex flex-1 gap-2" aria-hidden="true">{ideaFields.map(key => <span key={key} className={`h-2 flex-1 rounded-full motion-safe:transition-colors ${idea[key].trim() ? "bg-turq" : "bg-line"}`} />)}</div>
            <span className="font-semibold tabular-nums" role="status">{t(`${count}/5 tamamlandı`, `${count}/5 complete`)}</span>
          </div>
          <div className="space-y-5">
            {ideaFields.map(key => {
              const props = { id:key, value:idea[key], disabled:!ready, className:"field", placeholder:fields[key][1], maxLength:key==="name" || key==="tagline" ? 200 : 700,
                onChange:(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update({ ...idea, [key]:e.target.value }) };
              return <div key={key}>
                <label htmlFor={key} className="label">{fields[key][0]}</label>
                {key === "name" ? <input {...props}/> : <textarea {...props} rows={key === "tagline" ? 2 : 3}/>}
              </div>;
            })}
          </div>
          <p className="hint mt-4">{memoryOnly ? t("Sekme depolaması kapalı. Ayrılmadan metni indir.", "Storage is disabled. Download your text before leaving.") : t("Taslağın yalnızca bu sekmede saklanır. Kalıcı bir kopya için metni indir.", "Your draft stays in this tab. Download the text to keep a copy.")}</p>
          <button className="btn-text mt-2" disabled={!count} onClick={() => reset.current?.showModal()}><RotateCcw size={15}/>{t("Taslağı temizle", "Clear draft")}</button>
        </div>
        <div className="min-w-0 lg:sticky lg:top-24">
          <section aria-label={t("Önizleme", "Preview")} className="overflow-hidden rounded-3xl border border-line">
            <div className="wall flex min-h-48 items-end p-6 text-white sm:p-8" style={wallStyle(count === 5 ? "turq" : "cobalt", "idea")}>
              <div className="absolute inset-0 bg-gradient-to-r from-navy/90 to-navy/20" aria-hidden="true"/>
              <div className="absolute top-3 right-3 w-[30%] max-w-40" key={count}>
                <Icon3D name={["lightbulb","pen-line","flag","users","target","rocket"][count]} className="discovery-object h-auto w-full"/>
              </div>
              <h2 className="display relative w-[70%] text-3xl leading-none wrap-anywhere sm:text-4xl">{idea.name.trim() || t("Fikrin burada", "Your idea here")}</h2>
            </div>
            <div className="space-y-5 p-6 wrap-anywhere sm:p-8">
              <p className="text-lg leading-snug font-semibold">{idea.tagline.trim() || t("Tek cümlelik tanıtımın burada görünecek.", "Your one-line pitch will appear here.")}</p>
              {ideaFields.slice(2).map(key => <div key={key}>
                <h3 className="text-sm text-accent">{fields[key][0]}</h3>
                <p className="mt-1 whitespace-pre-line">{idea[key].trim() || "—"}</p>
              </div>)}
            </div>
          </section>
          <div className="mt-5 flex flex-wrap gap-2">
            {count === 5 && <PitchPractice idea={idea} />}
            <button disabled={!count} className="btn" onClick={download}><Download size={16}/>{t("Metni indir", "Download text")}</button>
            <button disabled={!count} className="btn" onClick={copy}><Copy size={16}/>{t("Kopyala", "Copy")}</button>
          </div>
          <p role="status" className="mt-2 text-sm text-ink-2">{message}</p>
          {count === 5 && !memoryOnly && <div className="rise mt-6">
            <Link href="/startuplar/yeni/" className="btn btn-primary" prefetch={false}>{t("Startup formuna git", "Open startup form")}<ArrowRight size={17}/></Link>
            <p className="hint">{t("Giriş yaptıktan sonra taslağı forma aktarabilir ve yayımlamadan önce düzenleyebilirsin.", "After signing in, import the draft and edit it before publishing.")}</p>
          </div>}
        </div>
      </div>
      <dialog ref={reset} aria-labelledby="clear-idea" className="fixed inset-0 m-auto w-[min(25rem,92vw)] rounded-3xl bg-white p-7 text-ink">
        <h2 id="clear-idea">{t("Taslak silinsin mi?", "Delete draft?")}</h2>
        <p className="mt-3">{t("Bu sekmedeki yanıtları geri getiremezsin.", "The answers in this tab cannot be recovered.")}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button className="btn" onClick={() => reset.current?.close()}>{t("Vazgeç", "Cancel")}</button>
          <button className="btn btn-danger" onClick={() => { update(blankIdea); reset.current?.close(); }}><Check size={16}/>{t("Sil", "Delete")}</button>
        </div>
      </dialog>
    </div>
  );
}
