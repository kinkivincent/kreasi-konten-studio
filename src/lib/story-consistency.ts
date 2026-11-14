import type { NicheKey } from "./niches";
import { usesOren } from "./niches";

/** Consistency rules shared by idea, script and scene prompts. */
export const STORY_RULES = `ATURAN KONSISTENSI CERITA (wajib):
1. Satu cerita utuh: awal (setup) → konflik → perkembangan → klimaks bila perlu → akhir yang logis. Konflik yang dibuka di awal HARUS selesai di akhir.
2. Setiap kejadian melanjutkan kejadian sebelumnya (sebab-akibat). Tidak ada lompatan tindakan, dan tidak ada pindah lokasi tanpa transisi yang terlihat (berjalan keluar, naik kendaraan, potongan waktu yang disebut).
3. Karakter, pakaian, lokasi, makanan, benda, posisi, dan kondisi objek tetap sama kecuali diubah oleh tindakan yang terlihat.
4. Perubahan harus berupa tindakan nyata. Contoh: papan tulisan tidak berubah sendiri — karakter membalik atau menggantinya.
5. Kondisi objek mengikuti urutan waktu. Contoh: makanan yang sudah habis tidak muncul utuh lagi kecuali ada yang mengisi ulang/membawa porsi baru.`;

export function nicheConsistencyRules(nicheKey: NicheKey, includeOren: boolean): string {
  const oren = usesOren(nicheKey, includeOren)
    ? "\n- Desain Oren tidak berubah di semua adegan (warna bulu, mata hijau, wajah bulat, telinga segitiga, ekor pendek, syal merah)."
    : "";
  if (nicheKey === "oren")
    return `KONSISTENSI NICHE OREN SHORTS:${oren}
- Pakaian/aksesori tambahan yang dipakai Oren tetap sama sampai ia melepasnya dengan tindakan yang terlihat.
- Tokoh pendukung, lokasi, dan benda penting tetap sama penampilannya selama cerita.`;
  if (nicheKey === "mukbang")
    return `KONSISTENSI NICHE MUKBANG STUDIO:${oren}
- Host (penampilan, pakaian), meja, peralatan makan, dan menu tetap sama sepanjang video.
- Kondisi makanan berkurang secara wajar sesuai urutan makan (utuh → digigit → setengah → habis); porsi baru hanya muncul bila terlihat dibawa/dituang.
- Saus, minuman, dan level pedas yang sudah disebut tidak berubah tanpa tindakan.`;
  return `KONSISTENSI TOPIK BEBAS:
- Sesuaikan dengan tema: tokoh, latar, benda, data, dan fakta yang sudah disebut tetap konsisten dari awal sampai akhir.`;
}

type SceneLike = { number: number; durationSec: number };

/**
 * Renumbers scenes 1..n and scales durations (0.5 s steps, min 1 s each) so they add up
 * exactly to the target: no empty time, no overlap, nothing cut off.
 */
export function fitScenesToDuration<T extends SceneLike>(scenes: T[], targetSec: number): T[] {
  if (scenes.length === 0) return scenes;
  const raw = scenes.map((s) =>
    Number.isFinite(s.durationSec) && s.durationSec > 0 ? s.durationSec : 1,
  );
  const sum = raw.reduce((a, b) => a + b, 0);
  const minTotal = scenes.length;
  const target = Math.max(targetSec, minTotal);
  const scaled = raw.map((d) => Math.max(1, Math.round((d / sum) * target * 2) / 2));
  let diff = target - scaled.reduce((a, b) => a + b, 0);
  // Push the rounding remainder onto the longest scenes, 0.5 s at a time.
  const order = scaled.map((_, i) => i).sort((a, b) => (scaled[b] ?? 0) - (scaled[a] ?? 0));
  let k = 0;
  while (Math.abs(diff) >= 0.25 && k < 10000) {
    const i = order[k % order.length] ?? 0;
    const cur = scaled[i] ?? 1;
    const step = diff > 0 ? 0.5 : -0.5;
    if (step > 0 || cur - 0.5 >= 1) {
      scaled[i] = cur + step;
      diff -= step;
    }
    k++;
  }
  return scenes.map((s, i) => ({ ...s, number: i + 1, durationSec: scaled[i] ?? 1 }));
}

/** Start/end second of every scene on one contiguous timeline. */
export function sceneTimeline(
  scenes: SceneLike[],
): { number: number; start: number; end: number }[] {
  let t = 0;
  return scenes.map((s) => {
    const start = t;
    t += s.durationSec;
    return { number: s.number, start, end: t };
  });
}

type IdeaLike = {
  conflict?: string | undefined;
  beginning?: string | undefined;
  middle?: string | undefined;
  end?: string | undefined;
  resolution?: string | undefined;
};

/** Structural gaps an idea still has (empty arc parts); shown as a warning, never auto-filled. */
export function ideaGaps(idea: IdeaLike): string[] {
  const parts: [keyof IdeaLike, string][] = [
    ["conflict", "konflik"],
    ["beginning", "alur awal"],
    ["middle", "perkembangan"],
    ["end", "akhir"],
    ["resolution", "penyelesaian konflik"],
  ];
  return parts.filter(([k]) => !idea[k]?.trim()).map(([, label]) => label);
}
