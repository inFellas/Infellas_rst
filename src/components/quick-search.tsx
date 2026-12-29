"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, CalendarDays, Compass, MessagesSquare, Rocket, Search, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useT } from "./i18n";

export function QuickSearch({ glass }: { glass: string }) {
  const { t } = useT();
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const routes = [
    { href: "/firsatlar/", label: t("Fırsatlar", "Opportunities"), Icon: Compass },
    { href: "/startuplar/", label: t("Startup’lar", "Startups"), Icon: Rocket },
    { href: "/ekip/", label: t("Ekip ilanları", "Team openings"), Icon: Users },
    { href: "/etkinlikler/", label: t("Etkinlikler", "Events"), Icon: CalendarDays },
    { href: "/forum/konular/", label: t("Forum konuları", "Forum topics"), Icon: MessagesSquare },
  ];
  const current = routes.findIndex(({ href }) => path.startsWith(href));
  if (current > 0) routes.unshift(...routes.splice(current, 1));

  function show() {
    setQuery("");
    dialog.current?.showModal();
    input.current?.focus();
    input.current?.select();
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k" ||
          event.altKey || event.shiftKey || event.defaultPrevented || event.isComposing ||
          document.querySelector("dialog[open]") ||
          (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input, textarea, select")))) return;
      event.preventDefault();
      show();
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  const title = t("Hızlı arama", "Quick search");
  const term = query.trim();
  const suffix = term ? "?" + new URLSearchParams({ ara: term }) : "";
  return (
    <>
      <button type="button" className={`icon-btn ${glass}`} onClick={show} aria-label={title}
        title={title + " (⌘ K / Ctrl K)"} aria-haspopup="dialog" aria-keyshortcuts="Meta+k Control+k">
        <Search size={20} />
      </button>
      <dialog ref={dialog} aria-label={title}
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          const links = Array.from(e.currentTarget.querySelectorAll("a"));
          if (e.key === "Enter" && e.target === input.current) {
            e.preventDefault();
            links[0].click();
          }
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          const items: HTMLElement[] = [input.current!, ...links];
          const at = items.indexOf(document.activeElement as HTMLElement);
          items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
        }}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(34rem,92vw)] overflow-y-auto rounded-3xl bg-white text-ink shadow-xl [&_:focus-visible]:outline-accent">
        <div className="p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" aria-label={t("Kapat", "Close")} onClick={() => dialog.current?.close()}><X size={20}/></button>
          </div>
          <input ref={input} type="search" className="field w-full" maxLength={100}
            aria-label={t("Arama metni", "Search term")} placeholder={t("Örn. robotik, tasarım, iklim", "Try robotics, design, climate")}
            value={query} onChange={e => setQuery(e.target.value)} />
          <p className="meta my-3">{term ? t("Hangi bölümde arayalım?", "Where should we search?") : t("Bir bölüm seç veya aramak istediğin kelimeyi yaz.", "Choose a section or enter a search term.")}</p>
          {routes.map(({ href, label, Icon }, index) => (
            <Link key={href} href={href + suffix} prefetch={false} onClick={() => dialog.current?.close()}
              className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold hover:bg-wash focus-visible:bg-accent-wash">
              <Icon size={20} className="text-accent"/>{label}
              {index === 0 && <kbd className="ml-auto hidden rounded-md border border-line px-2 text-sm text-ink-2 sm:block">↵</kbd>}
              <ArrowUpRight size={17} className={index ? "ml-auto" : "ml-auto sm:ml-0"}/>
            </Link>
          ))}
        </div>
      </dialog>
    </>
  );
}
