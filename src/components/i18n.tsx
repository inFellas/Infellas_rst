"use client";
import { createContext, useContext, useMemo } from "react";
import { makeT, type Lang } from "@/lib/lang";

const Ctx = createContext<Lang>("tr");
export const LangProvider = ({ lang, children }: { lang: Lang; children: React.ReactNode }) => <Ctx value={lang}>{children}</Ctx>;
export function useT() {
  const lang = useContext(Ctx);
  return useMemo(() => ({ lang, t: makeT(lang) }), [lang]);
}
