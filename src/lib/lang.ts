export type Lang = "tr" | "en";
export type Label = readonly [tr: string, en: string];
export type T = (tr: string, en: string) => string;

export const makeT = (lang: Lang): T => (tr, en) => (lang === "tr" ? tr : en);
export const pick = (label: Label | undefined, lang: Lang) => (label ? label[lang === "tr" ? 0 : 1] : "");
