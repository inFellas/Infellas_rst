"use client";

import Link from "@/components/link";
import { useState, useSyncExternalStore } from "react";
import { PenLine, ArrowUpRight, Compass, MessagesSquare, Rocket, RotateCcw, Users } from "lucide-react";
import { Icon3D, wallStyle } from "@/components/art/art";
import { useT } from "@/components/i18n";
import { pick, type Label } from "@/lib/lang";
import { FIELDS, OPPORTUNITY_KINDS, ROLE_KINDS, STAGES, WORK_MODES } from "@/lib/options";
import type { Wall } from "@/lib/art";

type Filter = { key: string; title: Label; options: Record<string, Label> };
type Goal = {
  label: Label; heading: Label; action: Label; path: string;
  icon: typeof Compass; object: string; wall: Wall; filters: Filter[];
};

const goals: Goal[] = [
  {
    label: ["Fırsat", "Opportunities"], heading: ["Neye başvurmak istiyorsun?", "What would you like to apply for?"],
    action: ["Fırsatları gör", "See opportunities"], path: "/firsatlar/", icon: Compass, object: "trophy", wall: "cobalt",
    filters: [
      { key: "tur", title: ["Fırsat türü", "Opportunity type"], options: OPPORTUNITY_KINDS },
      { key: "sure", title: ["Son başvuru", "Deadline"], options: {
        7: ["7 gün içinde", "Within 7 days"], 30: ["30 gün içinde", "Within 30 days"],
        90: ["90 gün içinde", "Within 90 days"], acik: ["Sürekli açık", "Rolling applications"],
      } },
    ],
  },
  {
    label: ["Ekip", "Teams"], heading: ["Nasıl bir ekip arıyorsun?", "How do you want to work?"],
    action: ["Açık rolleri gör", "Find open roles"], path: "/ekip/", icon: Users, object: "handshake", wall: "turq",
    filters: [
      { key: "tur", title: ["Rol", "Role"], options: ROLE_KINDS },
      { key: "calisma", title: ["Çalışma biçimi", "Work style"], options: WORK_MODES },
    ],
  },
  {
    label: ["Startup", "Startups"], heading: ["Hangi fikirler ilgini çekiyor?", "What ideas interest you?"],
    action: ["Startup’ları keşfet", "Explore startups"], path: "/startuplar/", icon: Rocket, object: "rocket", wall: "mercan",
    filters: [
      { key: "alan", title: ["Alan", "Field"], options: FIELDS },
      { key: "asama", title: ["Aşama", "Stage"], options: STAGES },
    ],
  },
  {
    label: ["Forum", "Forum"], heading: ["Hangi sorulara el atabilirsin?", "Which questions can you help with?"],
    action: ["Soruları gör", "Browse questions"], path: "/forum/konular/?tur=soru", icon: MessagesSquare, object: "messages-square", wall: "navy",
    filters: [
      { key: "durum", title: ["Çözüm durumu", "Status"], options: { acik: ["Çözüm bekleyen", "Unsolved"], cozuldu: ["Çözüldü", "Solved"] } },
      { key: "sira", title: ["Sıralama", "Order"], options: { yeni: ["En yeni", "Newest"], oy: ["En çok oy alanlar", "Most helpful"] } },
    ],
  },
];

const subscribe = () => () => {};

export function Explore() {
  // Don't accept a selection before React can carry it into the destination link.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const { lang, t } = useT();
  const [index, setIndex] = useState(0);
  const [preferences, setPreferences] = useState<Record<number, Record<string, string>>>({});
  const goal = goals[index];
  const values = preferences[index] ?? {};
  const [path, preset] = goal.path.split("?");
  const params = new URLSearchParams(preset);
  for (const { key } of goal.filters) if (values[key]) params.set(key, values[key]);
  const href = path + (params.size ? "?" + params : "");

  return (
    <section id="kesfet" aria-labelledby="explore-heading" className="wrap pt-12 sm:pt-20">
      <div className="grid items-stretch overflow-hidden rounded-[2rem] bg-wash lg:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0 px-5 py-7 sm:p-10 lg:p-12">
          <h2 id="explore-heading" className="display text-[clamp(2rem,4vw,3.6rem)] leading-none">{t("Bugün ne arıyorsun?", "What brings you here?")}</h2>
          <div role="group" aria-labelledby="explore-heading" className="mt-7 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {goals.map(({ label, icon: Icon }, i) => (
              <button key={i} disabled={!ready} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-1 text-[.82rem] font-semibold transition-colors sm:px-4 sm:text-sm ${i === index ? "border-accent bg-accent text-white" : "border-line bg-white hover:border-accent"}`}>
                <Icon size={16} aria-hidden="true" />{pick(label, lang)}
              </button>
            ))}
          </div>
          <div className="mt-8 border-t border-line-2 pt-6">
            <h3 aria-live="polite" className="text-xl">{pick(goal.heading, lang)}</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {goal.filters.map(({ key, title, options }) => (
                <label key={goal.path + key} className="min-w-0 text-sm font-semibold">
                  {pick(title, lang)}
                  <select disabled={!ready} className="field mt-2 w-full bg-white font-normal" value={values[key] ?? ""}
                    onChange={e => setPreferences({ ...preferences, [index]: { ...values, [key]: e.target.value } })}>
                    <option value="">{key === "sira" ? t("Son yanıta göre", "Latest activity") : t("Tümü", "All")}</option>
                    {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{pick(text, lang)}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link className="btn btn-primary group" prefetch={false} href={href}>{pick(goal.action, lang)}<ArrowUpRight size={18} className="motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>
              {Object.values(values).some(Boolean) && <button className="btn-text inline-flex items-center gap-1.5" onClick={() => setPreferences({ ...preferences, [index]: {} })}><RotateCcw size={15}/>{t("Sıfırla", "Reset")}</button>}
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="wall group relative order-first grid min-h-36 place-items-center overflow-hidden sm:min-h-44 lg:order-last" style={wallStyle(goal.wall, goal.path)}>
          <div className="absolute inset-0 bg-navy/15"/>
          <div key={goal.path} className="discovery-object absolute inset-0 grid place-items-center">
            <Icon3D name={goal.object} className="absolute h-[95%] w-auto max-w-[90%] object-contain motion-safe:transition-transform motion-safe:duration-700 group-hover:-rotate-6 group-hover:scale-105 lg:h-[78%]" />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line px-5 py-4 sm:px-8">
        <p className="font-medium">{t("Aklında bir fikir mi var? Hesap açmadan taslağını hazırla.", "Have an idea? Draft your pitch without signing up.")}</p>
        <Link className="link inline-flex min-h-10 items-center gap-2" href="/fikir-atolyesi/"><PenLine size={17}/>{t("Fikir Atölyesi", "Idea Studio")}</Link>
      </div>
    </section>
  );
}
