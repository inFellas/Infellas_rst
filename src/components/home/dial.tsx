"use client";
import { ArrowRight } from "lucide-react";
import Link from "@/components/link";
import { useState } from "react";
import { Cover } from "@/components/art/art";
import { useT } from "@/components/i18n";
import type { Art } from "@/lib/art";

export type DialItem = { slug: string; name: string; organization: string; days: number; date: string; checked: boolean; art: Art };

/** Every day of the first month, then every fifth day up to three months. */
const STOPS = [...Array.from({ length: 31 }, (_, i) => i), ...Array.from({ length: 12 }, (_, i) => 35 + i * 5)];

/** Drag the dot along the days: the opportunities that close within that time light up. `all` holds the days left of every one of them, `items` the first few. */
export function DeadlineDial({ items, all, truncated }: { items: DialItem[]; all: number[]; truncated: boolean }) {
  const { t } = useT();
  const first = Math.max(0, STOPS.findIndex((d) => d >= (items[Math.min(2, items.length - 1)]?.days ?? 7)));
  const [stop, setStop] = useState(first);
  const days = STOPS[stop];
  const count = all.filter((d) => d <= days).length;
  const number = truncated && count === all.length ? count + "+" : String(count);
  const at = (stop / (STOPS.length - 1)) * 100;
  return (
    <div>
      <p aria-live="polite" className="display max-w-[22ch] text-[clamp(1.9rem,4.4vw,3.5rem)] leading-[1.04]">
        {days === 0 ? t("Bugün ", "Today, ") : <>{t("Önümüzdeki ", "In the next ")}<span className="text-accent">{t(`${days} gün`, `${days} ${days === 1 ? "day" : "days"}`)}</span>{t(" içinde ", ", ")}</>}
        <span className="text-mercan">{t(`${number} fırsat`, `${number} ${count === 1 ? "opportunity" : "opportunities"}`)}</span>{t(" kapanıyor", count === 1 ? " closes" : " close")}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {[0, 7, 30, 90].map(day => (
          <button type="button" key={day} className={`btn btn-sm ${days === day ? "btn-on" : ""}`}
            aria-pressed={days === day} onClick={() => setStop(STOPS.indexOf(day))}>
            {day === 0 ? t("Bugün", "Today") : t(`${day} gün`, `${day} days`)}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <input type="range" min={0} max={STOPS.length - 1} value={stop} onChange={(e) => setStop(Number(e.target.value))} className="dial" style={{ "--at": `calc(${at}% + ${1.5 - at * 0.03}rem)` } as React.CSSProperties}
          aria-label={t("Kaç gün içinde kapananlar", "Closing within how many days")} aria-valuetext={t(`${days} gün`, `${days} days`)} />
        <div aria-hidden="true" className="mt-1 flex justify-between text-[0.88rem] font-semibold text-ink-3"><span>{t("Bugün", "Today")}</span><span>{t("90 gün", "90 days")}</span></div>
      </div>
      <ul className="mt-9 gap-x-6 gap-y-8 max-sm:-mx-4 max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:gap-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-3 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        {items.map((x) => {
          const on = x.days <= days;
          return (
            <li key={x.slug} className="group relative max-sm:w-[78vw] max-sm:shrink-0 max-sm:snap-center">
              <Cover art={x.art} seed={x.slug} name={x.slug} className={`aspect-[2/1] rounded-2xl transition-[opacity,filter,transform]! duration-500 ease-turn ${on ? "" : "scale-[0.96] opacity-35 grayscale"}`} iconClass="right-[5%] bottom-[-8%] h-[116%]">
                <p className="absolute bottom-3.5 left-4 flex items-end gap-1.5 text-white"><span className="display text-[2.9rem] leading-[0.8]">{x.days}</span><span className="text-[0.92rem] leading-tight font-semibold">{t("gün", x.days === 1 ? "day" : "days")}</span></p>
              </Cover>
              <h3 className="mt-3"><Link href={`/firsatlar/${x.slug}/`} className="transition-colors after:absolute after:inset-0 after:rounded-2xl group-hover:text-accent">{x.name}</Link></h3>
              <p className="meta mt-0.5">{x.organization}, {x.date} {!x.checked && <span className="tag tag-warn ml-1">{t("Doğrulanmalı", "To be verified")}</span>}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-9 flex flex-wrap gap-3">
        {count > 0 && <Link className="btn btn-primary" prefetch={false} href={`/firsatlar/?sure=${days}`}>
          {t("Seçili tarihleri gör", "See selected dates")}<ArrowRight size={17} aria-hidden="true" />
        </Link>}
        <Link className="btn" href="/firsatlar/">{t("Tüm fırsatlar", "All opportunities")}</Link>
      </div>
    </div>
  );
}
