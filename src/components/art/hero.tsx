"use client";
import type { Stage } from "./scene";
import { useEffect, useRef, useState } from "react";

// A browser that blocks storage throws on access: the stage is then tried on every visit.
const still = {
  get: () => { try { return sessionStorage.getItem("still"); } catch { return null; } },
  set: () => { try { sessionStorage.setItem("still", "1"); } catch { /* Nothing to remember. */ } },
};

/** The live stage. A still picture is shown first, and stays for anyone who prefers less motion or saves data. */
export function HeroStage() {
  const stage = useRef<Stage | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (saves || still.get()) return;
    let gone = false;
    const stop = () => {
      stage.current?.destroy();
      stage.current = null;
    };
    const update = async () => {
      if (reduced.matches) {
        stop();
        setLive(false);
        return;
      }
      try {
        const { mountStage } = await import("./scene");
        if (gone || reduced.matches || stage.current || !canvas.current) return;
        stage.current = mountStage(canvas.current, {
          onReady: () => setLive(true),
          onSlow: () => {
            // Remembered for this tab, so a slow machine does not stall again on every visit.
            still.set();
            setLive(false);
            stop();
          },
        });
      } catch { /* No WebGL: the picture stays. */ }
    };
    const element = canvas.current;
    const lost = (event: Event) => {
      event.preventDefault();
      stop();
      setLive(false);
    };
    element?.addEventListener("webglcontextlost", lost);
    element?.addEventListener("webglcontextrestored", update);
    const timer = setTimeout(update, 60);
    reduced.addEventListener("change", update);
    return () => {
      gone = true;
      clearTimeout(timer);
      reduced.removeEventListener("change", update);
      element?.removeEventListener("webglcontextlost", lost);
      element?.removeEventListener("webglcontextrestored", update);
      stop();
    };
  }, []);
  return (
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-deep">
        <picture>
          <source media="(max-aspect-ratio: 21/20)" srcSet="/art/hero-tall.webp" />
          <img src="/art/hero.webp" alt="" fetchPriority="high" className={`absolute inset-0 size-full object-cover ${live ? "" : "stage-poster"}`} />
        </picture>
        <canvas ref={canvas} className={`absolute inset-0 size-full ${live ? "opacity-100 motion-safe:transition-opacity motion-safe:duration-200" : "opacity-0"}`} />
      </div>
  );
}
