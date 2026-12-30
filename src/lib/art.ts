import type { FIELDS, OPPORTUNITY_KINDS } from "./options";

/**
 * Where the drawn pictures live. Browsers keep them for a year without asking again, so a changed
 * picture needs a new folder here and in globals.css.
 */
export const ART = "/art/v3";

/** A screen on which the hero stands its logo below the words. The stage in scene.ts draws the same line. */
export const TALL = "(max-aspect-ratio: 21/20)";

/** Shown when a page is shared and has no picture of its own. */
export const SHARE_IMAGE = `${ART}/og.jpg`;

/** Rendered pipe walls in public/art, and the flat colour each one fades into. */
export const WALLS = { cobalt: "#1628a4", navy: "#0a1140", turq: "#0a7a77", mercan: "#b92d13" } as const;
export type Wall = keyof typeof WALLS;
export type Art = { wall: Wall; icon: string };

export const KIND_ART: Record<keyof typeof OPPORTUNITY_KINDS, Art> = {
  yarisma: { wall: "cobalt", icon: "trophy" },
  hibe: { wall: "turq", icon: "hand-coins" },
  kulucka: { wall: "navy", icon: "rocket" },
  teknopark: { wall: "mercan", icon: "landmark" },
};
/** Several objects per kind, so that a list of twelve competitions is not twelve cups. */
const KIND_ICONS: Record<keyof typeof OPPORTUNITY_KINDS, string[]> = {
  yarisma: ["trophy", "medal", "target", "flag"],
  hibe: ["hand-coins", "coins", "piggy-bank"],
  kulucka: ["rocket", "sprout", "lightbulb"],
  teknopark: ["landmark", "building"],
};
export function opportunityArt(kind: string, slug: string): Art {
  const k = kind as keyof typeof OPPORTUNITY_KINDS, icons = KIND_ICONS[k];
  return { wall: KIND_ART[k].wall, icon: icons[(hash(slug) >>> 11) % icons.length] };
}
export const FIELD_ART: Record<keyof typeof FIELDS, Art> = {
  tarim: { wall: "turq", icon: "wheat" },
  egitim: { wall: "cobalt", icon: "graduation-cap" },
  saglik: { wall: "navy", icon: "heart-pulse" },
  enerji: { wall: "cobalt", icon: "zap" },
  "is-dunyasi": { wall: "mercan", icon: "briefcase" },
  turizm: { wall: "turq", icon: "plane" },
  finans: { wall: "navy", icon: "trending-up" },
  "e-ticaret": { wall: "turq", icon: "shopping-bag" },
  "yapay-zeka": { wall: "cobalt", icon: "sparkles" },
  oyun: { wall: "navy", icon: "gamepad-2" },
  cevre: { wall: "cobalt", icon: "leaf" },
  diger: { wall: "navy", icon: "shapes" },
};
const FORUM_ART: Record<string, Art> = {
  "b-fikir": { wall: "cobalt", icon: "lightbulb" },
  "b-ekip": { wall: "mercan", icon: "handshake" },
  "b-yatirim": { wall: "turq", icon: "hand-coins" },
  "b-yazilim": { wall: "navy", icon: "code-xml" },
  "b-donanim": { wall: "cobalt", icon: "cpu" },
  "b-pazarlama": { wall: "turq", icon: "megaphone" },
  "b-hukuk": { wall: "navy", icon: "scale" },
  "b-sektorler": { wall: "mercan", icon: "factory" },
  "b-vitrin": { wall: "cobalt", icon: "store" },
  "b-topluluk": { wall: "navy", icon: "users" },
};
export const forumArt = (slug: string | undefined): Art => FORUM_ART[slug ?? ""] ?? { wall: "navy", icon: "messages-square" };

/** The same text always gets the same picture. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const WALL_NAMES = Object.keys(WALLS) as Wall[];
export const wallOf = (seed: string) => WALL_NAMES[hash(seed) % WALL_NAMES.length];
