import { createServerFn } from "@tanstack/react-start";
import { runAiTask } from "./ai-tasks.server";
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
  type Idea,
  type ImagePrompt,
  type Scene,
  type Script,
  type Seo,
  type ThumbnailConcept,
  type VideoPrompt,
  type VoiceOver,
} from "./studio-types";

const scenesBlock = (
  scenes: {
    number: number;
    visual: string;
    narration: string;
    mood: string;
    shotType: string;
    durationSec: number;
  }[],
) =>
  scenes
    .map(
      (s) =>
        `Adegan ${s.number} (${s.durationSec} dtk, ${s.shotType}, mood: ${s.mood})\nVisual: ${s.visual}\nNarasi: ${s.narration}`,
    )
    .join("\n\n");

export const generateIdeas = createServerFn({ method: "POST" })
  .inputValidator(ideasInput)
  .handler(async ({ data }): Promise<AiResult<{ ideas: Idea[] }>> =>
    runAiTask(
      "ideas",
      `Buat ${data.count} ide konten viral untuk ${data.platform}.
Niche/topik: ${data.niche}
Target penonton: ${data.audience || "umum Indonesia, 18–34 tahun"}
Gaya/tone: ${data.tone || "bebas"}
Untuk tiap ide: judul singkat, hook pembuka (kalimat pertama yang diucapkan), angle unik, format (mis. listicle, storytelling, mitos vs fakta, POV), emosi target, viralScore 1–100 yang jujur, dan alasan singkat kenapa berpotensi viral.`,
    ),
  );

export const generateScript = createServerFn({ method: "POST" })
  .inputValidator(scriptInput)
  .handler(async ({ data }): Promise<AiResult<Script>> =>
    runAiTask(
      "script",
      `Tulis naskah YouTube Shorts berdurasi sekitar ${data.durationSec} detik (±2,5 kata per detik).
Ide: ${data.idea.title}
Hook awal: ${data.idea.hook}
Angle: ${data.idea.angle}
Gaya penyampaian: ${data.style || "storytelling cepat dan padat"}
Catatan tambahan: ${data.notes || "-"}
Struktur: hook (≤3 detik), 3–6 segmen isi dengan label (mis. Setup, Konflik, Twist, Payoff) dan timing (mis. "0:03–0:12"), lalu CTA singkat. Tiap segmen beri catatan visual singkat.`,
    ),
  );

export const generateScenes = createServerFn({ method: "POST" })
  .inputValidator(scenesInput)
  .handler(async ({ data }): Promise<AiResult<{ scenes: Scene[] }>> =>
    runAiTask(
      "scenes",
      `Pecah naskah berikut menjadi tepat ${data.sceneCount} adegan video vertikal untuk "${data.title}".
Gaya visual: ${data.visualStyle || "sinematik realistis"}
Naskah:
${data.scriptText}

Untuk tiap adegan: nomor urut mulai 1, durasi (detik), jenis shot (mis. close-up, wide, POV, drone), deskripsi visual yang konkret dan bisa digambar, potongan narasi yang diucapkan di adegan itu (ambil dari naskah), mood, dan transisi ke adegan berikutnya.`,
    ),
  );

export const generateImagePrompts = createServerFn({ method: "POST" })
  .inputValidator(imagePromptsInput)
  .handler(async ({ data }): Promise<AiResult<{ prompts: ImagePrompt[] }>> =>
    runAiTask(
      "imagePrompts",
      `Buat satu prompt gambar AI per adegan untuk video "${data.title}".
Tulis "prompt" dan "negativePrompt" dalam BAHASA INGGRIS (optimal untuk Midjourney, Flux, Imagen, dsb). "styleNotes" dalam Bahasa Indonesia (penjelasan singkat).
Gaya visual konsisten: ${data.style || "cinematic photorealistic"}
Rasio aspek: ${data.aspectRatio} (sebutkan di prompt sebagai komposisi, tanpa parameter --ar)
Karakter/subjek konsisten: ${data.character || "tidak ada karakter tetap"}
Prompt harus detail: subjek, aksi, lingkungan, pencahayaan, lensa/kamera, palet warna, mood. Hindari teks di dalam gambar.

Adegan:
${scenesBlock(data.scenes)}`,
    ),
  );

export const generateVideoPrompts = createServerFn({ method: "POST" })
  .inputValidator(videoPromptsInput)
  .handler(async ({ data }): Promise<AiResult<{ prompts: VideoPrompt[] }>> =>
    runAiTask(
      "videoPrompts",
      `Buat satu prompt motion/video AI per adegan untuk video "${data.title}", dioptimalkan untuk ${data.targetTool || "generator video AI umum (image-to-video)"}.
Tulis "prompt" dalam BAHASA INGGRIS: jelaskan gerakan subjek, gerakan kamera, kecepatan, atmosfer, dan perubahan cahaya—singkat tapi spesifik, 1 shot per prompt. "cameraMovement" dan "subjectMotion" dalam Bahasa Indonesia singkat. durationSec 3–10.

Adegan:
${scenesBlock(data.scenes)}

Prompt gambar awal (frame pertama) bila ada:
${data.imagePrompts.map((p) => `Adegan ${p.sceneNumber}: ${p.prompt}`).join("\n") || "-"}`,
    ),
  );

export const generateVoiceOver = createServerFn({ method: "POST" })
  .inputValidator(voiceOverInput)
  .handler(async ({ data }): Promise<AiResult<VoiceOver>> =>
    runAiTask(
      "voiceOver",
      `Ubah naskah berikut menjadi skrip voice-over Bahasa Indonesia yang siap dibacakan untuk "${data.title}".
Karakter suara: ${data.voiceCharacter || "narator pria/wanita hangat, usia 25–35"}
Tone: ${data.tone || "antusias tapi natural"}
Tulis kalimat pendek dan mudah diucapkan, tulis angka dengan huruf bila perlu, beri arahan intonasi tiap baris (mis. "pelan, berbisik", "naik, penekanan pada kata X"), dan jeda setelah baris (detik). Kaitkan ke nomor adegan bila ada (0 bila tidak).

Naskah:
${data.scriptText}

Narasi per adegan:
${data.scenes.map((s) => `Adegan ${s.number}: ${s.narration}`).join("\n") || "-"}`,
    ),
  );

export const generateThumbnails = createServerFn({ method: "POST" })
  .inputValidator(thumbnailInput)
  .handler(async ({ data }): Promise<AiResult<{ concepts: ThumbnailConcept[] }>> =>
    runAiTask(
      "thumbnail",
      `Buat 4 konsep thumbnail YouTube yang membuat orang ingin klik untuk video "${data.title}".
Ringkasan isi: ${data.summary || "-"}
Gaya: ${data.style || "kontras tinggi, ekspresif, sinematik"}
Tiap konsep: headline teks overlay (maks 4 kata, Bahasa Indonesia, huruf kapital), subtext opsional (maks 4 kata, boleh kosong), komposisi (letak subjek/teks), emosi, palet 3 warna dalam hex (#RRGGBB), dan imagePrompt BAHASA INGGRIS untuk membuat gambar latarnya tanpa teks.`,
    ),
  );

export const generateSeo = createServerFn({ method: "POST" })
  .inputValidator(seoInput)
  .handler(async ({ data }): Promise<AiResult<Seo>> =>
    runAiTask(
      "seo",
      `Buat paket SEO YouTube (Bahasa Indonesia) untuk video "${data.title}".
Ringkasan isi: ${data.summary || "-"}
Kata kunci utama: ${data.keyword || "tentukan sendiri dari judul"}
Berikan: 5 alternatif judul (≤70 karakter, kata kunci di depan), deskripsi 120–200 kata dengan kata kunci natural dan ajakan subscribe, 15–25 tag, 3–6 hashtag (diawali #, termasuk #shorts bila relevan), dan komentar tersemat yang memancing interaksi.`,
    ),
  );
