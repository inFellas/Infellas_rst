import type { Label } from "./lang";

export const OPPORTUNITY_KINDS = {
  yarisma: ["Yarışmalar", "Competitions"],
  hibe: ["Hibe ve destekler", "Grants and support"],
  kulucka: ["Kuluçka ve hızlandırma", "Incubators and accelerators"],
  teknopark: ["Teknoparklar", "Technology parks"],
} as const satisfies Record<string, Label>;

export const FIELDS = {
  tarim: ["Tarım", "Agriculture"],
  egitim: ["Eğitim", "Education"],
  saglik: ["Sağlık", "Health"],
  enerji: ["Enerji", "Energy"],
  "is-dunyasi": ["İş dünyası", "Business"],
  turizm: ["Turizm", "Tourism"],
  finans: ["Finans", "Finance"],
  "e-ticaret": ["E-ticaret", "E-commerce"],
  "yapay-zeka": ["Yapay zekâ", "Artificial intelligence"],
  oyun: ["Oyun", "Games"],
  cevre: ["Çevre", "Environment"],
  diger: ["Diğer", "Other"],
} as const satisfies Record<string, Label>;

export const STAGES = {
  fikir: ["Fikir", "Idea"],
  prototip: ["Prototip", "Prototype"],
  mvp: ["MVP", "MVP"],
  yayinda: ["Yayında", "Live"],
} as const satisfies Record<string, Label>;

export const ROLE_KINDS = {
  "kurucu-ortak": ["Kurucu ortak", "Co-founder"],
  "ekip-uyesi": ["Ekip üyesi", "Team member"],
} as const satisfies Record<string, Label>;

export const WORK_MODES = {
  uzaktan: ["Uzaktan", "Remote"],
  hibrit: ["Hibrit", "Hybrid"],
  ofiste: ["Ofiste", "On site"],
} as const satisfies Record<string, Label>;

export const TOPIC_KINDS = {
  soru: ["Soru", "Question"],
  tartisma: ["Tartışma", "Discussion"],
} as const satisfies Record<string, Label>;

export const REACTIONS = {
  yararli: ["Yararlı", "Helpful"],
  katiliyorum: ["Katılıyorum", "Agree"],
  tesekkur: ["Teşekkürler", "Thanks"],
  dusundurucu: ["Düşündürücü", "Thought-provoking"],
} as const satisfies Record<string, Label>;

export const APPLICATION_STATUS = {
  pending: ["İncelemede", "Under review"],
  accepted: ["Kabul edildi", "Accepted"],
  rejected: ["Reddedildi", "Declined"],
} as const satisfies Record<string, Label>;

export const NOTIFICATION_KINDS = {
  application: ["Startup'ıma başvuru geldiğinde", "Someone applies to my startup"],
  decision: ["Başvurum sonuçlandığında", "My application is decided"],
  application_message: ["Başvuru yazışmasında yeni mesaj", "New message about an application"],
  team_message: ["Ekipte yeni mesaj", "New team message"],
  comment: ["Startup'ıma yorum yapıldığında", "Someone comments on my startup"],
  update: ["Takip ettiğim startup güncelleme paylaştığında", "A startup I follow posts an update"],
  reply: ["Takip ettiğim konuya yanıt geldiğinde", "New reply in a topic I follow"],
  mention: ["Forumda benden bahsedildiğinde", "Someone mentions me in the forum"],
  deadline: ["Kaydettiğim fırsatın son tarihi yaklaştığında", "A saved opportunity is about to close"],
} as const satisfies Record<string, Label>;

export const REPORT_TARGETS = {
  startup: ["Startup", "Startup"],
  comment: ["Yorum", "Comment"],
  update: ["Güncelleme", "Update"],
  topic: ["Forum konusu", "Forum topic"],
  reply: ["Forum yanıtı", "Forum reply"],
  event: ["Etkinlik", "Event"],
  profile: ["Profil", "Profile"],
  application_message: ["Başvuru mesajı", "Application message"],
  team_message: ["Ekip mesajı", "Team message"],
} as const satisfies Record<string, Label>;
export type ReportTarget = keyof typeof REPORT_TARGETS;

/** Forum standing, from reputation. */
export const RANKS: { min: number; label: Label }[] = [
  { min: 0, label: ["Yeni üye", "New member"] },
  { min: 10, label: ["Üye", "Member"] },
  { min: 50, label: ["Katkıcı", "Contributor"] },
  { min: 200, label: ["Deneyimli", "Experienced"] },
  { min: 600, label: ["Uzman", "Expert"] },
  { min: 2000, label: ["Duayen", "Veteran"] },
];
export const rankOf = (reputation: number) => [...RANKS].reverse().find((r) => reputation >= r.min)!.label;

export type ForumStats = { topics: number; replies: number; solutions: number; reputation: number };
export const BADGES: { id: string; label: Label; about: Label; earned: (s: ForumStats) => boolean }[] = [
  { id: "ilk-konu", label: ["İlk konu", "First topic"], about: ["Forumda ilk konusunu açtı", "Opened a first topic"], earned: (s) => s.topics >= 1 },
  { id: "yanitlayan", label: ["Yanıtlayan", "Responder"], about: ["25 yanıt yazdı", "Wrote 25 replies"], earned: (s) => s.replies >= 25 },
  { id: "cozum", label: ["Çözüm ortağı", "Problem solver"], about: ["Bir yanıtı çözüm seçildi", "Had a reply chosen as the solution"], earned: (s) => s.solutions >= 1 },
  { id: "usta-cozum", label: ["Usta çözücü", "Master solver"], about: ["10 yanıtı çözüm seçildi", "Had 10 replies chosen as solutions"], earned: (s) => s.solutions >= 10 },
  { id: "mudavim", label: ["Müdavim", "Regular"], about: ["250 ileti yazdı", "Wrote 250 posts"], earned: (s) => s.topics + s.replies >= 250 },
];

export const PAGE_SIZE = 25;
export const REPLIES_PER_PAGE = 20;
