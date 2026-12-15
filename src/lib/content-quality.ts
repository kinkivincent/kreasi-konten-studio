/* eslint-disable prettier/prettier */
export type HookDimension = "clarity" | "curiosity" | "specificity" | "stakes" | "immediacy";
export type HookScore = { total: number; dimensions: Record<HookDimension, number>; strengths: string[]; improvements: string[]; label: "kuat" | "cukup" | "perlu diperbaiki" };
const DIMENSIONS: HookDimension[] = ["clarity", "curiosity", "specificity", "stakes", "immediacy"];
const LABELS: Record<HookDimension, string> = { clarity: "Kejelasan", curiosity: "Rasa penasaran", specificity: "Kekonkretan", stakes: "Taruhan/emosi", immediacy: "Kecepatan masuk ke inti" };
const clamp = (n: number) => Math.max(0, Math.min(5, n));
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);
export function scoreHook(input: string): HookScore {
  const hook = input.trim();
  if (!hook) {
    return { total: 0, dimensions: { clarity: 0, curiosity: 0, specificity: 0, stakes: 0, immediacy: 0 }, strengths: [], improvements: ["Kejelasan", "Rasa penasaran", "Kekonkretan", "Taruhan/emosi", "Kecepatan masuk ke inti"], label: "perlu diperbaiki" };
  }
  const tokens = words(hook);
  const hasConcreteDetail = /\d|\b(kali|detik|menit|hari|rupiah|rp|kg|gram|meter|pertama|terakhir)\b/i.test(hook);
  const curiosityCue = /\?|ternyata|rahasia|kenapa|bagaimana|sampai|justru|tapi|namun|ketika|akhirnya|tak disangka/i.test(hook);
  const stakesCue = /takut|gagal|hilang|hancur|menangis|selamat|bahaya|terjebak|rahasia|kehilangan|berani|lapar|pedas|ekstrem/i.test(hook);
  const immediateCue = /^(bayangkan|lihat|ini|ketika|suatu|hari|aku|saya|dia|seekor|cuma|hanya|jangan|ternyata|dalam)\b/i.test(hook);
  const vague = /\b(keren|menarik|seru|luar biasa|hal ini|sesuatu)\b/i.test(hook);
  const dimensions: Record<HookDimension, number> = {
    clarity: clamp((tokens.length >= 4 && tokens.length <= 18 ? 4 : tokens.length > 0 ? 3 : 0) - (vague ? 1 : 0)),
    curiosity: clamp((curiosityCue ? 4 : 2) + (hook.includes("?") ? 1 : 0)),
    specificity: clamp((hasConcreteDetail ? 4 : 2) + (tokens.length >= 6 && tokens.length <= 16 ? 1 : 0)),
    stakes: clamp((stakesCue ? 4 : 2) + (/[!…]/.test(hook) ? 1 : 0)),
    immediacy: clamp((immediateCue ? 4 : 2) + (tokens.length <= 12 && tokens.length > 0 ? 1 : 0)),
  };
  const total = Math.round((DIMENSIONS.reduce((sum, key) => sum + dimensions[key], 0) / 25) * 100);
  const strengths = DIMENSIONS.filter((key) => dimensions[key] >= 4).map((key) => LABELS[key]);
  const improvements = DIMENSIONS.filter((key) => dimensions[key] <= 2).map((key) => LABELS[key]);
  return { total, dimensions, strengths, improvements, label: total >= 80 ? "kuat" : total >= 60 ? "cukup" : "perlu diperbaiki" };
}
export type PackageLint = { severity: "error" | "warning" | "success"; code: string; message: string };
const normalize = (s: string) => s.toLocaleLowerCase("id").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2);
export function lintTitleThumbnail(title: string, thumbnailText: string): PackageLint[] {
  const result: PackageLint[] = [];
  const cleanTitle = title.trim();
  const cleanThumb = thumbnailText.trim();
  if (!cleanTitle) result.push({ severity: "error", code: "title-empty", message: "Judul video belum diisi." });
  else if (cleanTitle.length > 70) result.push({ severity: "warning", code: "title-long", message: "Judul lebih dari 70 karakter; cek apakah inti janji masih terlihat di layar kecil." });
  else result.push({ severity: "success", code: "title-length", message: "Panjang judul berada dalam rentang ringkas." });
  if (!cleanThumb) result.push({ severity: "warning", code: "thumbnail-empty", message: "Teks thumbnail belum diisi; pastikan visual tetap menyampaikan ide utama." });
  else if (cleanThumb.length > 32) result.push({ severity: "warning", code: "thumbnail-long", message: "Teks thumbnail terlalu panjang untuk dibaca cepat; ringkas menjadi beberapa kata." });
  const titleWords = new Set(normalize(cleanTitle));
  const thumbWords = normalize(cleanThumb);
  const overlap = thumbWords.filter((word) => titleWords.has(word));
  const ratio = thumbWords.length ? overlap.length / thumbWords.length : 0;
  if (thumbWords.length && ratio >= 0.6) result.push({ severity: "warning", code: "duplicate-promise", message: "Teks thumbnail terlalu mengulang judul. Gunakan thumbnail untuk menambah konteks atau emosi, bukan menyalin judul." });
  else if (thumbWords.length && ratio <= 0.2) result.push({ severity: "success", code: "complementary-copy", message: "Teks thumbnail relatif melengkapi judul, bukan mengulanginya." });
  if (cleanTitle && /\b(viral|terbaik|menarik|wajib tahu|kamu harus tahu)\b/i.test(cleanTitle) && normalize(cleanTitle).length < 5) result.push({ severity: "warning", code: "vague-title", message: "Judul berpotensi terlalu umum. Tambahkan objek, konflik, hasil, atau detail yang spesifik." });
  return result;
}
\nexport type HookCandidate = { formula: string; hook: string; score: HookScore };\n\nfunction cleanHookPhrase(value: string): string {\n  return value.replace(/^[\\s“”\"'`]+|[\\s“”\"'`]+$/g, "").replace(/[.!?]+$/g, "").trim();\n}\n\n/** Five deterministic editorial directions based only on the selected idea's wording. */\nexport function generateHookCandidates(title: string, originalHook: string): HookCandidate[] {\n  const subject = cleanHookPhrase(title) || cleanHookPhrase(originalHook);\n  if (!subject) return [];\n  const original = cleanHookPhrase(originalHook);\n  const lowerSubject = subject.toLocaleLowerCase("id");\n  const candidates = [\n    { formula: "Curiosity gap", hook: `Apa yang sebenarnya terjadi pada ${lowerSubject}?` },\n    { formula: "Stakes / emotional tension", hook: `${subject} — satu keputusan bisa mengubah semuanya!` },\n    { formula: "Unexpected contrast", hook: `Awalnya terlihat biasa, sampai ${lowerSubject} terjadi.` },\n    { formula: "Direct challenge", hook: `Bisakah ${lowerSubject} diselesaikan sampai akhir?` },\n    { formula: "Open with the moment", hook: original ? `Jangan lewatkan momen ini: ${original}` : `Lihat momen paling penting dari ${lowerSubject}!` },\n  ];\n  const seen = new Set<string>();\n  return candidates.filter((candidate) => {\n    const key = candidate.hook.toLocaleLowerCase("id");\n    if (seen.has(key)) return false;\n    seen.add(key);\n    return true;\n  }).map((candidate) => ({ ...candidate, score: scoreHook(candidate.hook) }));\n}\n