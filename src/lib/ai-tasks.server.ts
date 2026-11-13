import {
  GatewayError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
  generateResponse,
} from "@lovable.dev/ai-gateway";
import type { AiResult } from "./studio-types";

type JsonSchema = Record<string, unknown>;

const str = { type: "string" } as const;
const int = { type: "integer" } as const;
const num = { type: "number" } as const;
const arr = (items: JsonSchema) => ({ type: "array", items });
const obj = (properties: Record<string, JsonSchema>): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

const SYSTEM = `Kamu adalah produser konten video pendek senior di Indonesia: penulis naskah, sutradara, dan ahli growth YouTube Shorts/TikTok/Reels.
Tulis dalam Bahasa Indonesia yang natural, kekinian, dan mudah diucapkan (boleh sedikit bahasa gaul bila cocok), kecuali diminta bahasa Inggris.
Utamakan hook 1–3 detik yang kuat, retensi tinggi, alur jelas, dan fakta yang akurat. Jangan mengarang statistik spesifik; bila ragu, pakai bahasa umum.
Cerita harus logis dan berkesinambungan: sebab-akibat jelas, setiap perubahan kondisi terjadi lewat tindakan yang terlihat, dan konflik yang dibuka di awal selalu diselesaikan di akhir.
Selalu kembalikan JSON sesuai skema.`;

const ideaObj = obj({
  title: str,
  theme: str,
  premise: str,
  hook: str,
  conflict: str,
  beginning: str,
  middle: str,
  climax: str,
  end: str,
  resolution: str,
  continuityNotes: str,
  format: str,
  targetEmotion: str,
  viralScore: int,
  reason: str,
});

const sceneObj = obj({
  number: int,
  durationSec: num,
  shotType: str,
  visual: str,
  action: str,
  expression: str,
  location: str,
  continuity: str,
  narration: str,
  mood: str,
  transition: str,
});

export const SCHEMAS = {
  ideas: obj({ ideas: arr(ideaObj) }),
  ideasReview: obj({ ideas: arr(ideaObj), fixes: arr(str) }),
  script: obj({
    title: str,
    hook: str,
    segments: arr(obj({ label: str, timing: str, text: str, visualNote: str })),
    cta: str,
    estimatedDurationSec: int,
  }),
  scenes: obj({ scenes: arr(sceneObj) }),
  scenesReview: obj({ scenes: arr(sceneObj), fixes: arr(str) }),
  imagePrompts: obj({
    prompts: arr(obj({ sceneNumber: int, prompt: str, negativePrompt: str, styleNotes: str })),
  }),
  videoPrompts: obj({
    prompts: arr(
      obj({
        sceneNumber: int,
        prompt: str,
        cameraMovement: str,
        subjectMotion: str,
        durationSec: num,
      }),
    ),
  }),
  voiceOver: obj({
    voiceDirection: str,
    estimatedDurationSec: int,
    lines: arr(obj({ sceneNumber: int, text: str, direction: str, pauseAfterSec: num })),
  }),
  thumbnail: obj({
    concepts: arr(
      obj({
        headline: str,
        subtext: str,
        composition: str,
        emotion: str,
        colorPalette: arr(str),
        imagePrompt: str,
      }),
    ),
  }),
  seo: obj({
    titles: arr(str),
    description: str,
    tags: arr(str),
    hashtags: arr(str),
    pinnedComment: str,
  }),
} satisfies Record<string, JsonSchema>;

function extractText(response: unknown): string | null {
  if (!response || typeof response !== "object") return null;
  const output = (response as { output?: unknown }).output;
  if (!Array.isArray(output)) return null;
  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (part && typeof part === "object") {
        const p = part as { type?: unknown; text?: unknown; refusal?: unknown };
        if (p.type === "output_text" && typeof p.text === "string") return p.text;
        if (p.type === "refusal" && typeof p.refusal === "string") {
          throw new RefusalError(p.refusal);
        }
      }
    }
  }
  return null;
}

class RefusalError extends Error {}

function friendlyError(error: unknown): string {
  if (error instanceof RefusalError)
    return "AI menolak permintaan ini. Coba ubah topik atau kata-katanya.";
  if (error instanceof PaymentRequiredError)
    return "Kredit AI di workspace habis. Tambahkan kredit di pengaturan workspace Lovable, lalu coba lagi.";
  if (error instanceof RateLimitError)
    return "Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.";
  if (error instanceof PermissionDeniedError)
    return "Akses ke model AI ditolak oleh pengaturan workspace.";
  if (error instanceof GatewayError) {
    console.error("[ai] gateway error", error.code, error.httpStatus, error.ids);
    return "Layanan AI sedang bermasalah. Hasil mungkin belum terbuat—coba lagi sebentar lagi.";
  }
  console.error("[ai] unexpected error", error);
  return "Terjadi kesalahan saat memproses hasil AI. Coba lagi.";
}

export async function runAiTask<T>(
  name: keyof typeof SCHEMAS,
  userPrompt: string,
  effort: "low" | "medium" = "low",
): Promise<AiResult<T>> {
  try {
    const response = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions: SYSTEM,
      input: [{ role: "user", content: userPrompt }],
      reasoning: { effort },
      text: {
        format: { type: "json_schema", name, strict: true, schema: SCHEMAS[name] },
      },
    });
    const raw = extractText(response);
    if (!raw) return { ok: false, error: "AI tidak mengembalikan hasil. Coba lagi." };
    return { ok: true, data: JSON.parse(raw) as T };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}
