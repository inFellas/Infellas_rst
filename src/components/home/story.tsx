"use client";
import Link from "@/components/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Icon3D, wallStyle } from "@/components/art/art";
import type { Art } from "@/lib/art";

export type Step = { href: string; action: string; title: string; body: string; art: Art; labels: string[] };

// The picture wipes in by moving a clipping box up and its content down by the same amount. Animating `clip-path`
// instead repaints every frame, and a browser that falls behind leaves a half-drawn picture on the screen.
const Panel = ({ step, on, before, eager }: { step: Step; on: boolean; before?: boolean; eager?: boolean }) => {
  const shown = on || before;
  const move = "absolute inset-0 transition-transform duration-[900ms] ease-turn";
  return (
    <div className={`absolute inset-0 overflow-hidden transition-[transform,visibility] duration-[900ms] ease-turn ${shown ? "" : "invisible translate-y-full"}`} aria-hidden="true">
      <div className={`${move} ${shown ? "" : "-translate-y-full"}`}>
        <div className="wall absolute! inset-0 [background-size:54rem]!" style={wallStyle(step.art.wall, step.title)}>
          <div className={`absolute inset-x-0 top-[3%] mx-auto w-[56%] lg:w-[74%] transition-transform duration-[1100ms] ease-turn ${on ? "" : before ? "-translate-y-12 scale-90" : "translate-y-24 rotate-12"}`}><Icon3D name={step.art.icon} eager={eager} className="h-auto w-full" /></div>
          <ul className="absolute inset-x-6 bottom-6 flex flex-wrap gap-2">{step.labels.map((l, i) => <li key={l} style={{ transitionDelay: on ? `${250 + i * 70}ms` : "0ms" }} className={`rounded-full bg-white px-4 py-2 text-[0.92rem] font-semibold text-ink shadow-[0_8px_20px_-10px_rgb(5_8_40/0.7)] transition-[opacity,transform] duration-500 ease-turn ${on ? "" : "translate-y-3 opacity-0"}`}>{l}</li>)}</ul>
        </div>
      </div>
    </div>
  );
};

/** The way from an idea to a working team. The picture keeps pace with the step being read. */
export function Story({ title, steps }: { title: string; steps: Step[] }) {
  const [at, setAt] = useState(0);
  // The pictures of the later steps are fetched once the section is reached, before they are first shown.
  const [near, setNear] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>("li[data-i]") ?? []);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const distances = items.map(item => {
        const rect = item.getBoundingClientRect();
        return Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
      });
      if (distances.length) setAt(distances.indexOf(Math.min(...distances)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const seen = new IntersectionObserver(([entry]) => {
      // Also measured on the way out, so that a fast scroll does not leave an earlier step showing.
      schedule();
      if (entry.isIntersecting) {
        setNear(true);
        window.addEventListener("scroll", schedule, { passive: true });
      } else window.removeEventListener("scroll", schedule);
    });
    if (list.current) seen.observe(list.current);
    window.addEventListener("resize", schedule);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return (
    <div className="story-steps grid gap-x-20 lg:grid-cols-[1fr_1.05fr]">
      <div className="lg:sticky lg:top-24 lg:h-[calc(100svh-8rem)] lg:max-h-[46rem] [@media(max-height:600px)]:lg:static [@media(max-height:600px)]:lg:h-auto">
        <h2 className="display text-[clamp(1.9rem,4.4vw,3.5rem)] leading-[1.04]">{title}</h2>
        <div aria-hidden="true" className="mt-5 hidden gap-2 lg:flex">
          {steps.map((step, i) => <span key={step.href} className={`h-1.5 flex-1 rounded-full motion-safe:transition-colors ${i <= at ? "bg-accent" : "bg-line"}`} />)}
        </div>
        <div className="relative mt-6 hidden h-[calc(100%-10.5rem)] min-h-[20rem] overflow-hidden rounded-3xl lg:block">{steps.map((s, i) => <Panel key={s.title} step={s} on={i === at} before={i < at} eager={near} />)}</div>
      </div>
      <ol ref={list} className="max-lg:mt-8 max-lg:space-y-14">
        {steps.map((s, i) => (
          <li key={s.title} data-i={i} className="flex flex-col justify-center lg:min-h-[62svh] lg:first:pt-[10svh]">
            <div className="relative mb-5 aspect-square overflow-hidden rounded-3xl lg:hidden"><Panel step={s} on /></div>
            <div>
              <p className={`display text-[1.05rem] tracking-normal transition-colors duration-500 ${i === at ? "text-accent" : "text-accent lg:text-ink-3"}`}>{String(i + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}</p>
              <h3 className={`mt-1.5 text-[clamp(1.5rem,3vw,2.3rem)] leading-[1.08] font-[680] tracking-[-0.03em] transition-colors duration-500 [font-stretch:120%] ${i === at ? "" : "lg:text-ink-3"}`}>{s.title}</h3>
              <p className="mt-3.5 max-w-[46ch] text-[1.08rem] text-ink-2">{s.body}</p>
              <Link href={s.href} className="link mt-4 inline-flex min-h-11 items-center gap-2">{s.action}<ArrowUpRight size={16} /></Link>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
