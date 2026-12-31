import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { getViewer } from "./viewer";
import { makeT, type Lang } from "./lang";

/** Saved choice first, then the member's setting, else Turkish. */
export const getLang = cache(async (): Promise<Lang> => {
  const saved = (await cookies()).get("lang")?.value;
  if (saved === "tr" || saved === "en") return saved;
  const mine = (await getViewer())?.lang;
  if (mine) return mine;
  return "tr";
});

export const getT = async () => {
  const lang = await getLang();
  return { lang, t: makeT(lang) };
};
