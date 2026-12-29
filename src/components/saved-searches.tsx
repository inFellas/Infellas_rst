"use client";

import { Bookmark, X } from "lucide-react";
import Link from "@/components/link";
import { useState, useSyncExternalStore } from "react";
import { pick, type Label } from "@/lib/lang";
import { FIELDS, TOPIC_KINDS, OPPORTUNITY_KINDS, ROLE_KINDS, STAGES, WORK_MODES } from "@/lib/options";
import { useT } from "./i18n";
import type { Query } from "./ui";

const STORAGE_KEY = "infellas.saved-searches.v1";

const DEADLINES = {
  0: ["Bugün", "Today"],
  7: ["7 gün içinde", "Within 7 days"],
  30: ["30 gün içinde", "Within 30 days"],
  90: ["90 gün içinde", "Within 90 days"],
  acik: ["Sürekli açık", "Always open"],
} satisfies Record<string, Label>;

const ROUTES = {
  "/firsatlar/": {
    label: ["Fırsatlar", "Opportunities"],
    filters: {
      ara: null, tur: OPPORTUNITY_KINDS, asama: STAGES, sehir: null, sure: DEADLINES,
      gecmis: { 1: ["Geçmiş fırsatlar", "Past opportunities"] },
    },
  },
  "/startuplar/": {
    label: ["Startup'lar", "Startups"],
    filters: {
      ara: null, alan: FIELDS, asama: STAGES, sehir: null,
      rol: { 1: ["Açık rolü olan", "Has open roles"] },
    },
  },
  "/ekip/": {
    label: ["Açık roller", "Open roles"],
    filters: {
      ara: null, tur: ROLE_KINDS, calisma: WORK_MODES, sehir: null, firsat: null,
      "bana-uygun": { 1: ["Becerilerime uygun", "Matches my skills"] },
    },
  },
  "/forum/konular/": {
    label: ["Forum konuları", "Forum topics"],
    filters: {
      ara: null, etiket: null, tur: TOPIC_KINDS,
      durum: { acik: ["Çözüm bekleyen", "Unsolved"], cozuldu: ["Çözüldü", "Solved"] },
      sira: { yeni: ["En yeni", "Newest"], oy: ["En çok oy alanlar", "Most helpful"] },
      yanitsiz: { 1: ["Yanıtsız", "Unanswered"] },
      takip: { 1: ["Takip edilen", "Followed"] },
      okunmamis: { 1: ["Okunmamış", "Unread"] },
    },
  },
  "/etkinlikler/": { label: ["Etkinlikler", "Events"], filters: { ara: null } },
} satisfies Record<string, { label: Label; filters: Record<string, Record<string, Label> | null> }>;

type Route = keyof typeof ROUTES;
type Search = { route: Route; filters: Record<string, string>; opportunityName?: string };

function searchFrom(route: Route, query: Record<string, unknown>, opportunityName?: string): Search | null {
  const filters: Record<string, string> = {};
  for (const [key, options] of Object.entries(ROUTES[route].filters)) {
    const raw = query[key];
    if (typeof raw !== "string") continue;
    const value = key === "ara" ? raw.slice(0, 200).trim() : raw;
    if (key === "sure" && /^\d{1,3}$/.test(value)) {
      filters[key] = value;
      continue;
    }
    if (!value || value.length > 200 || (options && !Object.hasOwn(options, value))) continue;
    if (key === "firsat" && !/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)) continue;
    filters[key] = key === "firsat" ? value.toLowerCase() : value;
  }
  if (filters.gecmis) delete filters.sure;
  if (!Object.keys(filters).length) return null;
  return { route, filters, opportunityName: filters.firsat ? opportunityName?.slice(0, 200) : undefined };
}

function hrefFor({ route, filters }: Search) {
  return `${route}?${new URLSearchParams(filters)}`;
}

function snapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function subscribe(update: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) update();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(STORAGE_KEY, update);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(STORAGE_KEY, update);
  };
}

function readSearches(raw: string | null): Search[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const searches = new Map<string, Search>();
    for (const value of parsed) {
      if (!value || typeof value !== "object" || typeof value.route !== "string" ||
          !Object.hasOwn(ROUTES, value.route) || !value.filters || typeof value.filters !== "object") continue;
      const search = searchFrom(value.route, value.filters, typeof value.opportunityName === "string" ? value.opportunityName : undefined);
      if (search) searches.set(hrefFor(search), search);
    }
    return [...searches.values()];
  } catch {
    return [];
  }
}

type Props = {
  route?: Route;
  query?: Query;
  opportunityName?: string;
};

export function SavedSearches({ route, query, opportunityName }: Props = {}) {
  const { t, lang } = useT();
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const [message, setMessage] = useState("");
  const all = readSearches(raw);
  const active = route && query ? searchFrom(route, query, opportunityName) : null;
  const currentHref = active && hrefFor(active);
  const saved = route ? all.filter((search) => search.route === route) : all;
  const alreadySaved = saved.some((search) => hrefFor(search) === currentHref);
  const title = t("Kayıtlı aramalar", "Saved searches");

  function change(search: Search, remove = false) {
    try {
      const current = readSearches(window.localStorage.getItem(STORAGE_KEY));
      const href = hrefFor(search);
      const others = current.filter((entry) => hrefFor(entry) !== href);
      const next = remove ? others : [search, ...others];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_KEY));
      setMessage(remove ? t("Arama kaldırıldı.", "Search removed.") : t("Arama kaydedildi.", "Search saved."));
    } catch {
      setMessage(t("Bu tarayıcıda kayıtlı aramalar güncellenemedi.", "Could not update saved searches in this browser."));
    }
  }

  if (!active && !saved.length) return null;
  const list = (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {saved.map((search) => {
        const href = hrefFor(search);
        const options: Record<string, Record<string, Label> | null> = ROUTES[search.route].filters;
        const labels = Object.entries(search.filters).map(([key, value]) => {
          if (key === "sure" && !options[key]?.[value]) return t(`${value} gün içinde`, `Within ${value} ${value === "1" ? "day" : "days"}`);
          if (key === "ara") return `“${value}”`;
          if (key === "firsat") return search.opportunityName || t("Hedef fırsat", "Target opportunity");
          return pick(options[key]?.[value], lang) || value;
        }).join(" · ");
        const category = pick(ROUTES[search.route].label, lang);
        return (
          <li key={href} className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-white py-1 pr-1 pl-3">
            <Link href={href} className="link min-w-0 flex-1 wrap-anywhere py-2 text-sm">
              {!route && <span className="block text-xs font-semibold text-ink-2">{category}</span>}
              {labels}
            </Link>
            <button type="button" className="icon-btn shrink-0" aria-label={t(`${category} · ${labels} aramasını kaldır`, `Remove ${category} · ${labels} search`)} onClick={() => change(search, true)}>
              <X size={16} aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <section aria-label={title} className={route ? "mb-8" : undefined}>
      {route ? (
        <>
          {active && (
            <button type="button" className={`btn btn-sm ${alreadySaved ? "btn-on" : ""}`} disabled={alreadySaved} onClick={() => change(active)}>
              <Bookmark size={16} aria-hidden="true" />
              {alreadySaved ? t("Arama kayıtlı", "Search saved") : t("Aramayı kaydet", "Save search")}
            </button>
          )}
          {saved.length > 0 && (
            <details className={active ? "mt-2" : undefined}>
              <summary className="w-fit cursor-pointer rounded py-2 text-sm font-semibold text-ink-2">{title} ({saved.length})</summary>
              {list}
            </details>
          )}
        </>
      ) : (
        <>
          <h2 className="display text-[clamp(1.7rem,3vw,2.6rem)]">{title}</h2>
          <p className="meta mt-2">{t("Bu tarayıcıya kaydettiğin aramalar.", "Searches saved in this browser.")}</p>
          {list}
        </>
      )}
      <p role="status" className={message ? "mt-2 text-sm text-ink-2" : "sr-only"}>{message}</p>
    </section>
  );
}
