import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getViewer } from "./viewer";
import { makeT, type Lang } from "./lang";

/** Saved choice first, then the member's setting, then the browser: Turkish if it asks for Turkish, else English. */
export const getLang = cache(async (): Promise<Lang> => {
  const saved = (await cookies()).get("lang")?.value;
  if (saved === "tr" || saved === "en") return saved;
  const mine = (await getViewer())?.lang;
  if (mine) return mine;
  const first = (await headers()).get("accept-language")?.trim().slice(0, 2).toLowerCase();
  return first === "tr" ? "tr" : "en";
});

export const getT = async () => {
  const lang = await getLang();
  return { lang, t: makeT(lang) };
};
