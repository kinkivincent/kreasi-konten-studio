import type { Project } from "./studio-types";

/** Niche catalogue. Pure module: safe for both browser and server prompts. */
export const NICHE_KEYS = ["oren", "mukbang", "lainnya"] as const;
export type NicheKey = (typeof NICHE_KEYS)[number];

export const OREN_THEMES = [
  "Petualangan",
  "Persahabatan",
  "Kehidupan sehari-hari",
  "Perjuangan dan kesuksesan",
  "Komedi",
  "Cerita haru",
  "Menolong sesama",
  "Kejadian tak terduga",
] as const;

export const MUKBANG_THEMES = [
  "Street food",
  "Makanan pedas",
  "Mukbang makanan unik",
  "Korean food",
  "Seafood",
  "Dessert",
  "Food challenge",
  "ASMR eating",
] as const;

/** Value meaning "let the AI vary the theme". */
export const AUTO_THEME = "Variasi otomatis (AI)";

/** Canonical Oren identity, in English so it can be pasted verbatim into image/video prompts. */
export const OREN_CHARACTER_EN =
  "Oren, an adorable small orange tabby kitten with fluffy orange-and-white fur, large expressive green eyes, a rounded face, small triangular ears, a short fluffy tail, and a bright red scarf around the neck";

export const OREN_TRAITS_ID = [
  "Anak kucing oranye tabby kecil yang menggemaskan",
  "Bulu lembut oranye-putih",
  "Mata hijau besar yang ekspresif",
  "Wajah bulat, telinga kecil segitiga",
  "Ekor pendek berbulu",
  "Syal merah terang di leher",
] as const;

type NicheInfo = {
  key: NicheKey;
  label: string;
  tagline: string;
  themes: readonly string[];
  defaultVisualStyle: string;
};

export const NICHES: Record<NicheKey, NicheInfo> = {
  oren: {
    key: "oren",
    label: "Oren Shorts",
    tagline: "Cerita animasi si Oren, anak kucing bersyal merah.",
    themes: OREN_THEMES,
    defaultVisualStyle: "3D animated, Pixar-like",
  },
  mukbang: {
    key: "mukbang",
    label: "Mukbang Studio",
    tagline: "Konten makanan & mukbang yang menggugah selera.",
    themes: MUKBANG_THEMES,
    defaultVisualStyle: "Cinematic photorealistic",
  },
  lainnya: {
    key: "lainnya",
    label: "Topik bebas",
    tagline: "Niche lain dengan topik yang kamu tentukan sendiri.",
    themes: [],
    defaultVisualStyle: "Cinematic photorealistic",
  },
};

export const IDEA_COUNTS = ["1", "3", "5", "10"] as const;
export const DEFAULT_IDEA_COUNT = 3;
export const DEFAULT_DAILY_TARGET = 3;

export const DURATION_OPTIONS = [
  { value: "30", label: "30 detik" },
  { value: "45", label: "45 detik" },
  { value: "60", label: "60 detik" },
  { value: "90", label: "90 detik" },
  { value: "120", label: "2 menit" },
  { value: "180", label: "3 menit" },
] as const;
export const DEFAULT_DURATION_SEC = 60;

export const VIDEO_FORMATS = [
  "YouTube Shorts 9:16",
  "TikTok 9:16",
  "Instagram Reels 9:16",
  "YouTube 16:9",
] as const;
export type VideoFormat = (typeof VIDEO_FORMATS)[number];
export const DEFAULT_VIDEO_FORMAT: VideoFormat = "YouTube Shorts 9:16";
export const aspectOf = (format: string): "9:16" | "16:9" =>
  format.includes("16:9") ? "16:9" : "9:16";

/** Whether Oren belongs in this project's content. */
export function usesOren(nicheKey: NicheKey, includeOren: boolean): boolean {
  return nicheKey === "oren" || (nicheKey === "mukbang" && includeOren);
}

/** Niche instructions injected into every AI prompt for a project. */
export function nicheContext(nicheKey: NicheKey, includeOren: boolean): string {
  if (nicheKey === "oren") {
    return `NICHE: OREN SHORTS — cerita animasi pendek dengan karakter utama tetap bernama Oren.
Identitas Oren (WAJIB sama persis di semua adegan): ${OREN_CHARACTER_EN}.
Yang boleh berubah: pose, ekspresi, pakaian tambahan, lokasi, dan aktivitas sesuai cerita. Warna bulu, mata, bentuk wajah, telinga, ekor, dan syal merah TIDAK boleh berubah.`;
  }
  if (nicheKey === "mukbang") {
    const base = `NICHE: MUKBANG STUDIO — konten makanan & mukbang. Fokus pada makanan (tekstur, uap, saus, suara gigitan), suasana tempat makan, dan aktivitas makan yang bervariasi.`;
    return includeOren
      ? `${base}
Pengguna MEMILIH melibatkan Oren sebagai pemeran mukbang: ${OREN_CHARACTER_EN}. Identitas Oren harus konsisten di semua adegan.`
      : `${base}
JANGAN memasukkan karakter Oren, anak kucing, atau karakter hewan maskot apa pun. Pemeran adalah host manusia (atau hanya tangan) sesuai konsep.`;
  }
  return "";
}

/** Guarantees the canonical Oren identity appears in a generated image/video prompt. */
export function ensureOrenInPrompt(prompt: string): string {
  const p = prompt.toLowerCase();
  const hasAll =
    p.includes("orange tabby kitten") &&
    p.includes("green eyes") &&
    p.includes("red scarf") &&
    p.includes("triangular ears") &&
    p.includes("short fluffy tail");
  if (hasAll) return prompt;
  return `${OREN_CHARACTER_EN}. ${prompt}`;
}

/** Suggested scene count so every story beat fits: ~5 s per scene, min 4. */
export function suggestSceneCount(durationSec: number): number {
  return Math.min(40, Math.max(4, Math.round(durationSec / 5)));
}

/** Earlier stories in the same niche (excluding the given project) used to avoid repeats. */
export function getNicheHistory(projects: Project[], nicheKey: NicheKey, excludeId?: string) {
  return projects
    .filter((p) => p.nicheKey === nicheKey && p.id !== excludeId && !p.isDemo)
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Compact list of earlier ideas (chosen ones first) for the anti-repetition prompt. */
export function historyForPrompt(projects: Project[], nicheKey: NicheKey, excludeId?: string) {
  const out: { title: string; premise: string }[] = [];
  const seen = new Set<string>();
  const push = (title: string, premise: string) => {
    const k = title.trim().toLowerCase();
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push({ title: title.slice(0, 200), premise: premise.slice(0, 400) });
  };
  const history = getNicheHistory(projects, nicheKey, excludeId);
  for (const p of history)
    if (p.selectedIdea) push(p.selectedIdea.title, ideaPremise(p.selectedIdea));
  for (const p of history) for (const i of p.ideas) push(i.title, ideaPremise(i));
  return out.slice(0, 40);
}

function ideaPremise(i: {
  premise?: string | undefined;
  angle: string;
  conflict?: string | undefined;
}) {
  return [i.premise || i.angle, i.conflict].filter(Boolean).join(" — ");
}

export function isSameDay(a: number, b: number) {
  const x = new Date(a);
  const y = new Date(b);
  return (
    x.getFullYear() === y.getFullYear() &&
    x.getMonth() === y.getMonth() &&
    x.getDate() === y.getDate()
  );
}

/** Stories produced today in a niche: projects created today that have a chosen idea. */
export function storiesToday(projects: Project[], nicheKey: NicheKey, now: number) {
  return projects.filter(
    (p) => p.nicheKey === nicheKey && !p.isDemo && !!p.selectedIdea && isSameDay(p.createdAt, now),
  ).length;
}
