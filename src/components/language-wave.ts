"use client";

import { setLang } from "@/app/actions/account";
import type { Lang } from "@/lib/lang";

let pending = false;
let wave: ViewTransition | undefined;

// Build the original rippled reveal from the control's actual viewport position.
function frames(control: HTMLElement) {
  const rect = control.getBoundingClientRect();
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  return Array.from({ length: 9 }, (_, step) => {
    const t = step / 8;
    const points = Array.from({ length: 96 }, (_, i) => {
      const a = i * Math.PI / 48;
      const r = radius * t * 1.02 + Math.sin(t * Math.PI) * 18 * Math.sin(9 * a + t * 7);
      return Math.round(x + r * Math.cos(a)) + "px " + Math.round(y + r * Math.sin(a)) + "px";
    });
    return { clipPath: "polygon(" + points.join(",") + ")" };
  });
}

export async function changeLanguage(next: Lang, control: HTMLElement) {
  if (pending || document.documentElement.lang === next) return;
  pending = true;
  wave?.skipTransition();
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    if (reduce || !document.startViewTransition) {
      await setLang(next);
      if (!reduce) document.querySelector("main")?.animate([{opacity:.6},{opacity:1}], {duration:260});
      return;
    }
    const keyframes = frames(control);
    root.classList.add("language-wave");
    const transition = document.startViewTransition(async () => {
      // Cookie writes already re-render the current route. Wait for React's actual DOM commit.
      await setLang(next);
      if (root.lang !== next) await new Promise<void>(resolve => {
        const done = () => { observer.disconnect(); clearTimeout(timer); resolve(); };
        const observer = new MutationObserver(() => { if (root.lang === next) done(); });
        const timer = setTimeout(done, 800);
        observer.observe(root, {attributes:true,attributeFilter:["lang"]});
      });
    });
    wave = transition;
    const clear = () => {
      if (wave === transition) { wave = undefined; root.classList.remove("language-wave"); }
    };
    transition.finished.then(clear, clear);
    await transition.ready;
    root.animate(keyframes, {
      pseudoElement:"::view-transition-new(root)", duration:680, easing:"cubic-bezier(.22,.75,.25,1)",
    });
  } catch {
    // Navigation or a tab switch can interrupt a browser transition.
    wave?.skipTransition();
    if (!wave) root.classList.remove("language-wave");
  } finally {
    pending = false;
  }
}
