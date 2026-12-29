"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { visit } from "@/lib/visit";

/** The address inside the site that a press on this element leads to, or null when the browser should handle it. */
function destination(target: EventTarget | null) {
  const a = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!a || a.origin !== location.origin || a.hasAttribute("download") || a.dataset.native !== undefined) return null;
  if (a.target && a.target !== "_self") return null;
  // A jump within the page needs no request.
  if (a.hash && a.pathname === location.pathname && a.search === location.search) return null;
  return a.pathname + a.search + a.hash;
}

/** Follows the site's links without a page load, and starts fetching a page when the pointer rests on its link. */
export function Navigation() {
  const router = useRouter();
  useEffect(() => { visit.started = true; }, []);
  useEffect(() => {
    let resting: ReturnType<typeof setTimeout>;
    const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const to = destination(e.target);
      if (!to) return;
      e.preventDefault();
      clearTimeout(resting);
      router.push(to);
    };
    const rest = (e: PointerEvent) => {
      clearTimeout(resting);
      const to = destination(e.target);
      if (!to || to === location.pathname + location.search) return;
      resting = setTimeout(() => router.prefetch(to, { kind: "full" }), e.pointerType === "mouse" ? 90 : 0);
    };
    document.addEventListener("click", click);
    // A mouse announces itself by hovering, a finger only by touching.
    if (!saves) for (const type of ["pointerover", "pointerdown"] as const) document.addEventListener(type, rest, { passive: true });
    return () => {
      clearTimeout(resting);
      document.removeEventListener("click", click);
      for (const type of ["pointerover", "pointerdown"] as const) document.removeEventListener(type, rest);
    };
  }, [router]);
  return null;
}
