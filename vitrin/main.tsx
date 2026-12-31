// The showcase on GitHub Pages: the real opening and stage, without anything that needs a server.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { HeroStage } from "../src/components/art/hero";
import { Wordmark } from "../src/components/logo";

const COPY = {
  en: { title: ["What if", "it works"], lead: "Meet student founders, find funding for your idea and build your first prototype together.", other: "Türkçe" },
  tr: { title: ["Ya", "tutarsa"], lead: "Öğrenci girişimcilerle tanış, fikrine uygun desteği bul ve ilk prototipini ekibinle geliştir.", other: "English" },
};

function Showcase() {
  const [lang, setLang] = useState<keyof typeof COPY>("tr");
  const t = COPY[lang], next = lang === "en" ? "tr" : "en";
  return (
    <main>
      <section className="hero on-dark relative isolate flex min-h-dvh overflow-hidden bg-deep text-white select-none">
        <HeroStage opening>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,#1628a4_12%,#1628a4d9_36%,#1628a400_50%)] [@media(min-aspect-ratio:21/20)]:bg-[linear-gradient(90deg,#1628a4f2_4%,#1628a4c4_36%,#1628a400_62%)]" />
        </HeroStage>
        <header className="absolute inset-x-0 top-0 z-10">
          <div className="wrap flex h-17 items-center justify-between">
            <Wordmark className="h-7 w-auto" />
            <button type="button" lang={next} className="btn btn-ghost" onClick={() => { setLang(next); document.documentElement.lang = next; }}>{t.other}</button>
          </div>
        </header>
        <div className="wrap flex flex-col justify-start pt-28 pb-24 lg:justify-center lg:pt-24">
          <h1 className="rise text-[clamp(3.9rem,10.6vw,9.6rem)] leading-[0.88] tracking-[-0.04em]">{t.title[0]}<br /><span className="whitespace-nowrap">{t.title[1]}<span className="hero-question ml-[0.085em] inline-block origin-bottom text-safran">?</span></span></h1>
          <p className="rise mt-6 max-w-[34ch] text-[clamp(1.08rem,1.5vw,1.35rem)] leading-snug font-medium text-white [animation-delay:0.12s]">{t.lead}</p>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Showcase />);
