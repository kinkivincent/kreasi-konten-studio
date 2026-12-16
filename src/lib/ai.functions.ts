import { createServerFn } from "@tanstack/react-start";
import { runAiTask } from "./ai-tasks.server";
import {
  AUTO_THEME,
  ensureOrenInPrompt,
  NICHES,
  nicheContext,
  suggestSceneCount,
  usesOren,
} from "./niches";
import { fitScenesToDuration, nicheConsistencyRules, STORY_RULES } from "./story-consistency";
import {
  ideasInput,
  imagePromptsInput,
  scenesInput,
  scriptInput,
  seoInput,
  thumbnailInput,
  videoPromptsInput,
  voiceOverInput,
  type AiResult,
  type ConsistencyReview,
  type Idea,
  type ImagePrompt,
  type NicheRef,
  type Scene,
  type Script,
  type Seo,
  type ThumbnailConcept,
  type VideoPrompt,
  type VoiceOver,
} from "./studio-types";

type SceneIn = {
  number: number;
  visual: string;
  narration: string;
  mood: string;
  shotType: string;
  durationSec: number;
  action: string;
  expression: string;
  location: string;
  continuity: string;
};

const scenesBlock = (scenes: SceneIn[]) =>
  scenes
    .map((s) =>
      [
        `Adegan ${s.number} (${s.durationSec} dtk, ${s.shotType}, mood: ${s.mood})`,
        `Visual: ${s.visual}`,
        s.action && `Aksi/gerakan: ${s.action}`,
        s.expression && `Ekspresi: ${s.expression}`,
        s.location && `Lokasi & suasana: ${s.location}`,
        s.continuity && `Kondisi akhir adegan: ${s.continuity}`,
        `Narasi: ${s.narration}`,
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");

/** Niche header prepended to every prompt; empty for free-topic projects. */
const withNiche = (niche: NicheRef, body: string) => {
  const ctx = nicheContext(niche.key, niche.includeOren);
  return ctx ? `${ctx}\n\n${body}` : body;
};

/** Niche + story-consistency rules, for prompts that write or break down a story. */
const withStoryRules = (niche: NicheRef, body: string) =>
  withNiche(
    niche,
    `${STORY_RULES}\n${nicheConsistencyRules(niche.key, niche.includeOren)}\n\n${body}`,
  );

const UNCHECKED: ConsistencyReview = { checked: false, fixes: [] };

export const generateIdeas = createServerFn({ method: "POST" })
  .inputValidator(ideasInput)
  .handler(async ({ data }): Promise<AiResult<{ ideas: Idea[]; review: ConsistencyReview }>> => {
    const info = NICHES[data.niche.key];
    const themeLine =
      data.niche.key === "lainnya"
        ? `Niche/topik: ${data.topic}`
        : !data.theme || data.theme === AUTO_THEME
          ? `Tema: variasikan otomatis antar ide, pilih dari: ${info.themes.join(", ")}. Jangan semua ide bertema sama.${data.topic ? `\nFokus tambahan: ${data.topic}` : ""}`
          : `Tema: ${data.theme}${data.topic ? `\nFokus tambahan: ${data.topic}` : ""}`;
    const series = data.storyMode === "bersambung";
    const modeLine = series
      ? `Mode: CERITA BERSAMBUNG (diminta pengguna). Ide-ide membentuk episode berurutan (episode 1 → 2 → 3 …). Tiap episode tetap punya konflik yang selesai di episode itu, lalu boleh memberi kaitan ringan ke episode berikutnya.${data.history.length ? " Lanjutkan dari cerita terakhir di riwayat (yang paling atas)." : ""} Sebut nomor episode di judul.`
      : "Mode: CERITA MANDIRI. Setiap ide adalah cerita terpisah yang berdiri sendiri: tokoh pendukung, lokasi, benda, dan kejadian satu ide TIDAK boleh muncul atau dirujuk di ide lain.";
    const history = data.history.length
      ? `\n\nRIWAYAT CERITA DI NICHE INI (terbaru di atas) — JANGAN mengulang. Bukan cuma ganti judul: variasikan konflik, lokasi, aktivitas, alur, dan ending:\n${data.history
          .map((h, i) => `${i + 1}. ${h.title} — ${h.premise}`)
          .join("\n")}`
      : "";
    const brief = `Format ${data.format}, durasi sekitar ${data.durationSec} detik.
${themeLine}
${modeLine}
Target penonton: ${data.audience || "umum Indonesia, semua umur"}
Gaya/tone: ${data.tone || "bebas sesuai tema"}`;

    const first = await runAiTask<{ ideas: Idea[] }>(
      "ideas",
      withStoryRules(
        data.niche,
        `Kamu adalah AI Story Director. Buat tepat ${data.count} ide video.
${brief}

Untuk tiap ide isi: title (judul menarik), theme (tema yang dipakai), premise (premis 1–2 kalimat), hook (kalimat/visual pembuka 1–3 detik), conflict (konflik atau daya tarik utama yang dibuka di awal), beginning (alur awal/setup), middle (perkembangan: usaha tokoh dan akibatnya, berurutan), climax (puncak; isi "" bila cerita tidak butuh klimaks), end (akhir cerita), resolution (bagaimana konflik di awal selesai, harus nyambung dengan end), continuityNotes (daftar tokoh, pakaian, lokasi, makanan, dan benda penting beserta kondisinya yang harus tetap sama), format (mis. storytelling, POV, challenge, ASMR), targetEmotion, viralScore 1–100 yang jujur, reason (potensi menarik penonton).
Alur harus muat dalam ±${data.durationSec} detik — jangan memasukkan lebih banyak kejadian daripada yang bisa ditampilkan.${history}`,
      ),
    );
    if (!first.ok) return first;

    // Consistency pass: the AI re-reads every idea, fixes contradictions, and reports what it changed.
    const review = await runAiTask<{ ideas: Idea[]; fixes: string[] }>(
      "ideasReview",
      withStoryRules(
        data.niche,
        `Kamu editor cerita. Periksa konsistensi setiap ide di bawah SEBELUM ditampilkan ke pengguna.
${brief}

Cek tiap ide: (a) awal → konflik → perkembangan → klimaks → akhir saling menyambung sebab-akibat; (b) konflik di awal benar-benar selesai di resolution; (c) tidak ada tindakan tokoh yang berubah tanpa proses, benda/makanan/lokasi yang berubah tanpa tindakan terlihat, atau objek yang muncul lagi padahal sudah habis/rusak; (d) muat di ±${data.durationSec} detik; (e) ${series ? "episode berurutan dan nyambung, tapi tiap episode tetap tuntas" : "setiap ide berdiri sendiri, tidak meminjam tokoh/kejadian dari ide lain"}; (f) aturan niche dipatuhi.
Jika ada masalah, PERBAIKI langsung isi ide tersebut (boleh ubah bagian mana pun kecuali tetap di tema yang sama). Kembalikan semua ${first.data.ideas.length} ide dengan urutan sama, plus "fixes": daftar singkat Bahasa Indonesia perbaikan yang kamu lakukan (format "Ide 2: ..."); kosongkan bila tidak ada.

IDE:
${JSON.stringify(first.data.ideas)}`,
      ),
      "medium",
    );
    const reviewed = review.ok && review.data.ideas.length === first.data.ideas.length;
    const ideas = reviewed ? review.data.ideas : first.data.ideas;
    return {
      ok: true,
      data: {
        // `angle` is what older screens read; it carries the premise.
        ideas: ideas.map((i) => ({ ...i, angle: i.premise ?? "" })),
        review: reviewed ? { checked: true, fixes: review.data.fixes } : UNCHECKED,
      },
    };
  });

export const generateScript = createServerFn({ method: "POST" })
  .inputValidator(scriptInput)
  .handler(async ({ data }): Promise<AiResult<Script>> => {
    const i = data.idea;
    const arc = [
      i.premise && `Premis: ${i.premise}`,
      i.conflict && `Konflik: ${i.conflict}`,
      i.beginning && `Awal: ${i.beginning}`,
      i.middle && `Tengah: ${i.middle}`,
      i.end && `Akhir: ${i.end}`,
    ]
      .filter(Boolean)
      .join("\n");
    const segs = Math.min(12, Math.max(3, Math.round(data.durationSec / 12)));
    return runAiTask(
      "script",
      withStoryRules(
        data.niche,
        `Tulis naskah lengkap untuk ${data.format || "YouTube Shorts 9:16"} berdurasi sekitar ${data.durationSec} detik (±2,5 kata per detik untuk narasi; boleh ada momen tanpa narasi).
Ide: ${i.title}
Hook awal: ${i.hook}
Angle: ${i.angle}
${arc}
Gaya penyampaian: ${data.style || "storytelling cepat dan padat"}
Profil suara kreator: ${data.creatorVoiceProfile ? JSON.stringify(data.creatorVoiceProfile) : "belum diatur"}
Catatan tambahan: ${data.notes || "-"}
Ikuti tone, ritme, diksi, frasa khas, kata yang dihindari, dan gaya CTA sesuai profil bila diisi.
Ikuti alur ide apa adanya (jangan menambah konflik baru yang tidak diselesaikan).${i.climax ? `\nKlimaks: ${i.climax}` : ""}${i.resolution ? `\nPenyelesaian konflik: ${i.resolution}` : ""}${i.continuityNotes ? `\nHarus tetap konsisten: ${i.continuityNotes}` : ""}
Struktur: hook (≤3 detik), sekitar ${segs} segmen isi dengan label (mis. Setup, Konflik, Twist, Payoff) dan timing (mis. "0:03–0:12") yang menutupi seluruh ${data.durationSec} detik tanpa celah atau tumpang tindih, lalu CTA singkat. Semua peristiwa penting dari awal sampai ending harus ada. Tiap segmen beri catatan visual singkat.`,
      ),
    );
  });

export const generateScenes = createServerFn({ method: "POST" })
  .inputValidator(scenesInput)
  .handler(async ({ data }): Promise<AiResult<{ scenes: Scene[]; review: ConsistencyReview }>> => {
    const countLine =
      data.sceneCount > 0
        ? `Pecah menjadi tepat ${data.sceneCount} adegan.`
        : `Pecah menjadi sebanyak adegan yang diperlukan (perkiraan ${suggestSceneCount(data.targetDurationSec)} adegan, tiap adegan 3–8 detik). Jangan dibatasi 10 detik total.`;
    const first = await runAiTask<{ scenes: Scene[] }>(
      "scenes",
      withStoryRules(
        data.niche,
        `Buat breakdown adegan video untuk "${data.title}". Target durasi total: ${data.targetDurationSec} detik — jumlah durationSec semua adegan harus PERSIS ${data.targetDurationSec}, tanpa waktu kosong atau tumpang tindih.
${countLine}
Seluruh peristiwa penting dari awal sampai akhir naskah harus masuk, berurutan, tanpa ada bagian cerita yang hilang atau terpotong. Adegan terakhir menutup konflik.
Setiap adegan dimulai TEPAT dari kondisi akhir adegan sebelumnya (posisi tokoh, benda, makanan, lokasi). Pindah lokasi hanya lewat transisi yang terlihat.
Gaya visual: ${data.visualStyle || "sinematik realistis"}
Naskah:
${data.scriptText}

Untuk tiap adegan: number (mulai 1), durationSec, shotType (close-up, wide, POV, dsb), visual (deskripsi visual konkret yang bisa digambar), action (aksi & gerakan karakter/objek; tiap perubahan kondisi benda ditulis sebagai tindakan), expression (ekspresi karakter; untuk makanan tulis reaksi), location (lokasi & suasana), continuity (kondisi akhir adegan: posisi tokoh, pakaian, kondisi benda/makanan yang dibawa ke adegan berikutnya), narration (potongan narasi/voice-over di adegan itu dari naskah; "" bila tanpa narasi), mood, transition ke adegan berikutnya.`,
      ),
    );
    if (!first.ok) return first;

    const review = await runAiTask<{ scenes: Scene[]; fixes: string[] }>(
      "scenesReview",
      withStoryRules(
        data.niche,
        `Kamu script supervisor (pengawas kontinuitas). Periksa breakdown adegan berikut SEBELUM ditampilkan.
Cek berurutan dari adegan 1 sampai terakhir: (a) tiap adegan melanjutkan "continuity" adegan sebelumnya — tidak ada lompatan tindakan, perubahan posisi, atau pindah lokasi tanpa transisi; (b) benda/makanan/papan/pakaian tidak berubah tanpa tindakan terlihat, dan yang sudah habis/rusak tidak kembali utuh tanpa alasan; (c) karakter dan desainnya tetap; (d) semua peristiwa penting naskah ada dan konflik selesai di akhir; (e) total durasi = ${data.targetDurationSec} detik.
Jika ada masalah, PERBAIKI adegannya (boleh menambah adegan transisi pendek bila perlu, maksimal 40 adegan). Kembalikan daftar adegan lengkap yang sudah benar plus "fixes": daftar singkat Bahasa Indonesia perbaikan (format "Adegan 3: ..."); kosongkan bila tidak ada.

Naskah:
${data.scriptText}

ADEGAN:
${JSON.stringify(first.data.scenes)}`,
      ),
      "medium",
    );
    const reviewed = review.ok && review.data.scenes.length > 0;
    const scenes = reviewed ? review.data.scenes : first.data.scenes;
    return {
      ok: true,
      data: {
        scenes: fitScenesToDuration(scenes.slice(0, 40), data.targetDurationSec),
        review: reviewed ? { checked: true, fixes: review.data.fixes } : UNCHECKED,
      },
    };
  });

export const generateImagePrompts = createServerFn({ method: "POST" })
  .inputValidator(imagePromptsInput)
  .handler(async ({ data }): Promise<AiResult<{ prompts: ImagePrompt[] }>> => {
    const oren = usesOren(data.niche.key, data.niche.includeOren);
    const res = await runAiTask<{ prompts: ImagePrompt[] }>(
      "imagePrompts",
      withNiche(
        data.niche,
        `Buat satu prompt gambar AI per adegan (total ${data.scenes.length}) untuk video "${data.title}".
Tulis "prompt" dan "negativePrompt" dalam BAHASA INGGRIS (optimal untuk Midjourney, Flux, Imagen, dsb). "styleNotes" dalam Bahasa Indonesia (penjelasan singkat).
Gaya visual konsisten: ${data.style || "cinematic photorealistic"}
Rasio aspek: ${data.aspectRatio} (sebutkan di prompt sebagai komposisi, tanpa parameter --ar)
${oren ? "Setiap prompt WAJIB memuat deskripsi identitas Oren secara lengkap dan sama persis, lalu pose/ekspresi/aksi/lokasi adegan itu." : `Karakter/subjek konsisten: ${data.character || "tidak ada karakter tetap"}`}
Prompt harus detail: subjek, aksi, ekspresi, lingkungan, pencahayaan, lensa/kamera, palet warna, mood. Hindari teks di dalam gambar.
Jaga kontinuitas antar adegan: pakaian, lokasi, benda, dan kondisi makanan/objek di tiap prompt mengikuti "Kondisi akhir" adegan sebelumnya; jangan memunculkan kembali benda yang sudah habis/hilang.

Adegan:
${scenesBlock(data.scenes)}`,
      ),
    );
    if (!res.ok || !oren) return res;
    return {
      ok: true,
      data: {
        prompts: res.data.prompts.map((p) => ({ ...p, prompt: ensureOrenInPrompt(p.prompt) })),
      },
    };
  });

export const generateVideoPrompts = createServerFn({ method: "POST" })
  .inputValidator(videoPromptsInput)
  .handler(async ({ data }): Promise<AiResult<{ prompts: VideoPrompt[] }>> => {
    const oren = usesOren(data.niche.key, data.niche.includeOren);
    const res = await runAiTask<{ prompts: VideoPrompt[] }>(
      "videoPrompts",
      withNiche(
        data.niche,
        `Buat satu prompt motion/video AI per adegan (total ${data.scenes.length}) untuk video "${data.title}", dioptimalkan untuk ${data.targetTool || "generator video AI umum (image-to-video)"}.
Tulis "prompt" dalam BAHASA INGGRIS: jelaskan gerakan subjek, ekspresi, gerakan kamera, kecepatan, atmosfer, dan perubahan cahaya—singkat tapi spesifik, 1 shot per prompt.${oren ? " Sebut identitas Oren lengkap di tiap prompt agar karakter tidak berubah." : ""} "cameraMovement" dan "subjectMotion" dalam Bahasa Indonesia singkat. durationSec ikuti durasi adegan (3–10). Gerakan harus berawal dari kondisi awal adegan dan berakhir di "Kondisi akhir" adegan itu; perubahan benda terjadi lewat tindakan yang terlihat.

Adegan:
${scenesBlock(data.scenes)}

Prompt gambar awal (frame pertama) bila ada:
${data.imagePrompts.map((p) => `Adegan ${p.sceneNumber}: ${p.prompt}`).join("\n") || "-"}`,
      ),
    );
    if (!res.ok || !oren) return res;
    return {
      ok: true,
      data: {
        prompts: res.data.prompts.map((p) => ({ ...p, prompt: ensureOrenInPrompt(p.prompt) })),
      },
    };
  });

export const generateVoiceOver = createServerFn({ method: "POST" })
  .inputValidator(voiceOverInput)
  .handler(async ({ data }): Promise<AiResult<VoiceOver>> =>
    runAiTask(
      "voiceOver",
      withNiche(
        data.niche,
        `Ubah naskah berikut menjadi skrip voice-over Bahasa Indonesia yang natural dan siap dibacakan untuk "${data.title}".
Karakter suara: ${data.voiceCharacter || "narator pria/wanita hangat, usia 25–35"}
Tone: ${data.tone || "antusias tapi natural"}
Tulis kalimat pendek dan mudah diucapkan, tulis angka dengan huruf bila perlu, beri arahan intonasi tiap baris (mis. "pelan, berbisik", "naik, penekanan pada kata X"), dan jeda setelah baris (detik). Kaitkan ke nomor adegan bila ada (0 bila tidak). Adegan tanpa narasi boleh dilewati.

Naskah:
${data.scriptText}

Narasi per adegan:
${data.scenes.map((s) => `Adegan ${s.number}: ${s.narration || "(tanpa narasi)"}`).join("\n") || "-"}`,
      ),
    ),
  );

export const generateThumbnails = createServerFn({ method: "POST" })
  .inputValidator(thumbnailInput)
  .handler(async ({ data }): Promise<AiResult<{ concepts: ThumbnailConcept[] }>> => {
    const oren = usesOren(data.niche.key, data.niche.includeOren);
    const res = await runAiTask<{ concepts: ThumbnailConcept[] }>(
      "thumbnail",
      withNiche(
        data.niche,
        `Buat 4 konsep thumbnail YouTube yang membuat orang ingin klik untuk video "${data.title}".
Ringkasan isi: ${data.summary || "-"}
Gaya: ${data.style || "kontras tinggi, ekspresif, sinematik"}
Tiap konsep: headline teks overlay (maks 4 kata, Bahasa Indonesia, huruf kapital), subtext opsional (maks 4 kata, boleh kosong), komposisi (letak subjek/teks), emosi, palet 3 warna dalam hex (#RRGGBB), dan imagePrompt BAHASA INGGRIS untuk membuat gambar latarnya tanpa teks.`,
      ),
    );
    if (!res.ok || !oren) return res;
    return {
      ok: true,
      data: {
        concepts: res.data.concepts.map((c) => ({
          ...c,
          imagePrompt: ensureOrenInPrompt(c.imagePrompt),
        })),
      },
    };
  });

export const generateSeo = createServerFn({ method: "POST" })
  .inputValidator(seoInput)
  .handler(async ({ data }): Promise<AiResult<Seo>> =>
    runAiTask(
      "seo",
      withNiche(
        data.niche,
        `Buat paket SEO YouTube (Bahasa Indonesia) untuk video "${data.title}".
Ringkasan isi: ${data.summary || "-"}
Kata kunci utama: ${data.keyword || "tentukan sendiri dari judul"}
Berikan: 5 alternatif judul (≤70 karakter, kata kunci di depan), deskripsi 120–200 kata dengan kata kunci natural dan ajakan subscribe, 15–25 tag, 3–6 hashtag (diawali #, termasuk #shorts bila relevan), dan komentar tersemat yang memancing interaksi.`,
      ),
    ),
  );
