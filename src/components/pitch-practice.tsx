"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw, Timer, X } from "lucide-react";
import { useT } from "./i18n";
import type { Idea } from "@/lib/idea";

const duration = 60_000;

/** This rehearsal uses a monotonic clock. Background tabs may throttle the paint timer. */
export function PitchPractice({ idea }: { idea: Idea }) {
  const { t } = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [remaining, setRemaining] = useState(duration);
  const [end, setEnd] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const running = end !== null;
  const seconds = Math.ceil(remaining / 1000);
  const finished = remaining === 0;
  const cards = [
    [t("Fikrin", "Your idea"), idea.tagline],
    [t("Kimin için?", "Who is it for?"), idea.audience],
    [t("Sorun", "Problem"), idea.problem],
    [t("Çözüm", "Solution"), idea.solution],
  ];

  useEffect(() => {
    if (end === null) return;
    const tick = () => {
      const left = Math.max(0, end - performance.now());
      setRemaining(left);
      if (!left) setEnd(null);
    };
    const timer = window.setInterval(tick, 100);
    return () => window.clearInterval(timer);
  }, [end]);

  function reset() {
    setRemaining(duration);
    setEnd(null);
    setSlide(0);
  }

  function toggle() {
    if (end !== null) {
      setRemaining(Math.max(0, end - performance.now()));
      setEnd(null);
    } else setEnd(performance.now() + remaining);
  }

  return (
    <>
      <button type="button" className="btn" aria-haspopup="dialog" onClick={() => {
        reset();
        dialog.current?.showModal();
      }}><Timer size={17}/>{t("60 saniye prova", "60-second rehearsal")}</button>
      <dialog ref={dialog} aria-label={t("Sunum provası", "Pitch rehearsal")} onClose={() => setEnd(null)}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") setSlide(i => Math.max(0, i - 1));
          if (event.key === "ArrowRight") setSlide(i => Math.min(cards.length - 1, i + 1));
        }}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(92vw,42rem)] overflow-auto rounded-3xl bg-white p-5 text-ink sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="min-w-0 wrap-anywhere">{idea.name}</h2>
          <button className="icon-btn shrink-0" type="button" aria-label={t("Kapat","Close")} onClick={() => dialog.current?.close()}><X size={20}/></button>
        </div>
        <p className="meta mt-2">{t("Kartları oklarla değiştir. Mikrofon kullanılmaz.", "Use the arrows to change cards. No microphone needed.")}</p>
        <div className="mt-5 rounded-2xl bg-navy p-5 text-white sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-white/90">{slide + 1} / {cards.length} · {cards[slide][0]}</span>
            <span role="timer" className={`text-3xl font-bold tabular-nums ${seconds <= 10 ? "text-safran" : "text-white"}`}>{seconds === 60 ? "1:00" : "0:" + String(seconds).padStart(2,"0")}</span>
          </div>
          <div className="my-4 h-1 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
            <div className="h-full origin-left bg-safran motion-safe:transition-transform motion-safe:duration-100 motion-safe:ease-linear" style={{transform:`scaleX(${remaining/duration})`}}/>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <p key={slide} className="rise min-h-32 text-[clamp(1.2rem,3vw,1.7rem)] leading-snug font-semibold whitespace-pre-line wrap-anywhere">{cards[slide][1]}</p>
          </div>
          <div className="on-dark mt-5 flex justify-between">
            <button type="button" className="btn btn-ghost" aria-label={t("Önceki kart","Previous card")} disabled={!slide} onClick={() => setSlide(slide-1)}><ArrowLeft size={19}/></button>
            <button type="button" className="btn btn-ghost" aria-label={t("Sonraki kart","Next card")} disabled={slide===cards.length-1} onClick={() => setSlide(slide+1)}><ArrowRight size={19}/></button>
          </div>
        </div>
        <p role="status" className="mt-4 font-semibold text-turq">{finished && t("Süre doldu. Sunumunu kısaltıp tekrar deneyebilirsin.", "Time’s up. Trim your pitch and try again.")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {!finished && <button type="button" className="btn btn-primary" onClick={toggle}>
            {running ? <Pause size={16}/> : <Play size={16}/>}
            {running ? t("Duraklat", "Pause") : remaining === duration ? t("Başlat", "Start") : t("Devam et", "Resume")}
          </button>}
          <button type="button" className="btn" onClick={reset}><RotateCcw size={16}/>{t("Sıfırla","Reset")}</button>
        </div>
      </dialog>
    </>
  );
}
