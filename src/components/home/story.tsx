"use client";
import { useEffect, useRef, useState } from "react";
import { Icon3D, wallStyle } from "@/components/art/art";
import type { Art } from "@/lib/art";

export type Step = { title: string; body: string; art: Art; labels: string[] };

const Panel = ({ step, on, before }: { step: Step; on: boolean; before?: boolean }) => (
  <div className="wall absolute inset-0 transition-[clip-path] duration-[900ms] ease-turn [background-size:54rem]!" aria-hidden="true"
    style={{ ...wallStyle(step.art.wall, step.title), clipPath: on || before ? "inset(0 0 0 0)" : "inset(100% 0 0 0)" }}>
    <div className={`absolute inset-x-0 top-[3%] mx-auto w-[56%] lg:w-[74%] transition-transform duration-[1100ms] ease-turn ${on ? "" : before ? "-translate-y-12 scale-90" : "translate-y-24 rotate-12"}`}><Icon3D name={step.art.icon} className="h-auto w-full" /></div>
    <ul className="absolute inset-x-6 bottom-6 flex flex-wrap gap-2">{step.labels.map((l, i) => <li key={l} style={{ transitionDelay: on ? `${250 + i * 70}ms` : "0ms" }} className={`rounded-full bg-white px-4 py-2 text-[0.92rem] font-semibold text-ink shadow-[0_8px_20px_-10px_rgb(5_8_40/0.7)] transition-[opacity,transform] duration-500 ease-turn ${on ? "" : "translate-y-3 opacity-0"}`}>{l}</li>)}</ul>
  </div>
);

/** The way from an idea to a working team. The picture keeps pace with the step being read. */
export function Story({ title, steps }: { title: string; steps: Step[] }) {
  const [at, setAt] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i)); }), { rootMargin: "-48% 0px -48% 0px" });
    list.current?.querySelectorAll("li[data-i]").forEach((li) => seen.observe(li));
    return () => seen.disconnect();
  }, []);
  return (
    <div className="grid gap-x-20 lg:grid-cols-[1fr_1.05fr]">
      <div className="lg:sticky lg:top-24 lg:h-[calc(100svh-8rem)] lg:max-h-[46rem]">
        <h2 className="display text-[clamp(1.9rem,4.4vw,3.5rem)] leading-[1.04]">{title}</h2>
        <div className="relative mt-9 hidden h-[calc(100%-10.5rem)] min-h-[20rem] overflow-hidden rounded-3xl lg:block">{steps.map((s, i) => <Panel key={s.title} step={s} on={i === at} before={i < at} />)}</div>
      </div>
      <ol ref={list} className="max-lg:mt-8 max-lg:space-y-14">
        {steps.map((s, i) => (
          <li key={s.title} data-i={i} className="flex flex-col justify-center lg:min-h-[62svh] lg:first:pt-[10svh]">
            <div className="relative mb-5 aspect-square overflow-hidden rounded-3xl lg:hidden"><Panel step={s} on /></div>
            <div>
              <p className={`display text-[1.05rem] tracking-normal transition-colors duration-500 ${i === at ? "text-accent" : "text-accent lg:text-ink-3"}`}>{i + 1}</p>
              <h3 className={`mt-1.5 text-[clamp(1.5rem,3vw,2.3rem)] leading-[1.08] font-[680] tracking-[-0.03em] transition-colors duration-500 [font-stretch:120%] ${i === at ? "" : "lg:text-ink-3"}`}>{s.title}</h3>
              <p className="mt-3.5 max-w-[46ch] text-[1.08rem] text-ink-2">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
