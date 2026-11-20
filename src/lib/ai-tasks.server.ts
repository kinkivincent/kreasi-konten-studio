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

const GEMINI_MODEL = "gemini-3.8-flash";

class RefusalError extends Error {}
class GeminiHttpError extends Error {
  constructor(
    public status: number,
    public detail: string,
  ) {
    super(`Gemini HTTP ${status}`);
  }
}

/** Gemini's JSON-schema subset: drop keys it may reject. */
function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (!schema || typeof schema !== "object") return schema;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(schema)) {
    if (k === "additionalProperties") continue;
    out[k] = toGeminiSchema(v);
  }
  return out;
}

function friendlyError(error: unknown): string {
  if (error instanceof RefusalError)
    return "AI menolak permintaan ini. Coba ubah topik atau kata-katanya.";
  if (error instanceof GeminiHttpError) {
    console.error("[ai] gemini error", error.status, error.detail.slice(0, 500));
    if (error.status === 429)
      return "Kuota atau batas permintaan Gemini tercapai. Tunggu sebentar lalu coba lagi.";
    if (error.status === 400 && /API key/i.test(error.detail))
      return "GEMINI_API_KEY tidak valid. Periksa kembali key di pengaturan secret.";
    if (error.status === 401 || error.status === 403)
      return "Akses Gemini ditolak. Periksa GEMINI_API_KEY dan izin project Google AI Studio.";
    return "Layanan Gemini sedang bermasalah. Coba lagi sebentar lagi.";
  }
  console.error("[ai] unexpected error", error);
  return "Terjadi kesalahan saat memproses hasil AI. Coba lagi.";
}

export async function runAiTask<T>(
  name: keyof typeof SCHEMAS,
  userPrompt: string,
  effort: "low" | "medium" = "low",
): Promise<AiResult<T>> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey)
    return {
      ok: false,
      error: "GEMINI_API_KEY belum diatur. Tambahkan secret tersebut lalu coba lagi.",
    };
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiSchema(SCHEMAS[name]),
            thinkingConfig: { thinkingBudget: effort === "medium" ? 4096 : 1024 },
          },
        }),
      },
    );
    if (!res.ok) throw new GeminiHttpError(res.status, await res.text());
    const json = (await res.json()) as {
      promptFeedback?: { blockReason?: string };
      candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
    };
    if (json.promptFeedback?.blockReason) throw new RefusalError(json.promptFeedback.blockReason);
    const cand = json.candidates?.[0];
    if (cand?.finishReason === "SAFETY") throw new RefusalError("SAFETY");
    const raw = cand?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!raw) return { ok: false, error: "AI tidak mengembalikan hasil. Coba lagi." };
    return { ok: true, data: JSON.parse(raw) as T };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}
