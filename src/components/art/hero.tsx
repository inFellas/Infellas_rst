"use client";
import { useEffect, useRef, useState } from "react";

/** The live stage. A still picture is shown first, and stays for anyone who prefers less motion or saves data. */
export function HeroStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saves || sessionStorage.getItem("still") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop = () => {}, gone = false;
    const timer = setTimeout(async () => {
      try {
        const { mountStage } = await import("./scene");
        if (!gone && canvas.current) stop = mountStage(canvas.current, { onReady: () => setLive(true), onSlow: () => { sessionStorage.setItem("still", "1"); setLive(false); stop(); stop = () => {}; } }).destroy;
      } catch { /* No WebGL: the picture stays. */ }
    }, 60);
    return () => { gone = true; clearTimeout(timer); stop(); };
  }, []);
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-deep">
      <picture>
        <source media="(max-aspect-ratio: 21/20)" srcSet="/art/hero-tall.webp" />
        <img src="/art/hero.webp" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
      </picture>
      <canvas ref={canvas} className={`absolute inset-0 size-full transition-opacity duration-700 ${live ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
