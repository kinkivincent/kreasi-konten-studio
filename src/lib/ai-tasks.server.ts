import type { AiResult } from "./studio-types";
import { getGeminiRuntimeEnv } from "./gemini-env.server";

type JsonSchema = Record<string, unknown>;
type GeminiErrorPayload = { error?: { message?: string; status?: string; code?: number } };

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
  viralScore: num,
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
    prompts: arr(obj({ sceneNumber: int, prompt: str, cameraMovement: str, subjectMotion: str, durationSec: num })),
  }),
  voiceOver: obj({
    voiceDirection: str,
    estimatedDurationSec: int,
    lines: arr(obj({ sceneNumber: int, text: str, direction: str, pauseAfterSec: num })),
  }),
  thumbnail: obj({
    concepts: arr(obj({ headline: str, subtext: str, composition: str, emotion: str, colorPalette: arr(str), imagePrompt: str })),
  }),
  seo: obj({
    titles: arr(str),
    description: str,
    tags: arr(str),
    hashtags: arr(str),
    pinnedComment: str,
  }),
} satisfies Record<string, JsonSchema>;

class RefusalError extends Error {}
class GeminiRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

// Gemini's JSON schema supports this subset. The full schema remains for local validation.
function toGeminiSchema(schema: JsonSchema): Record<string, unknown> {
  const type = schema.type;
  const result: Record<string, unknown> = {};
  if (typeof type === "string") result.type = type.toUpperCase();
  if (Array.isArray(schema.required)) result.required = schema.required;
  if (schema.properties && typeof schema.properties === "object") {
    result.properties = Object.fromEntries(
      Object.entries(schema.properties as Record<string, JsonSchema>).map(([key, value]) => [
        key,
        toGeminiSchema(value),
      ]),
    );
  }
  if (schema.items && typeof schema.items === "object") {
    result.items = toGeminiSchema(schema.items as JsonSchema);
  }
  if (Array.isArray(schema.enum)) result.enum = schema.enum;
  return result;
}

function validateValue(value: unknown, schema: JsonSchema, path = "hasil"): string | null {
  const type = schema.type;
  if (type === "string" && typeof value !== "string") return `${path} harus berupa teks`;
  if (type === "integer" && !Number.isInteger(value)) return `${path} harus berupa bilangan bulat`;
  if (type === "number" && (typeof value !== "number" || !Number.isFinite(value))) {
    return `${path} harus berupa angka`;
  }
  if (type === "array") {
    if (!Array.isArray(value)) return `${path} harus berupa daftar`;
    if (schema.items && typeof schema.items === "object") {
      for (let i = 0; i < value.length; i++) {
        const issue = validateValue(value[i], schema.items as JsonSchema, `${path}[${i}]`);
        if (issue) return issue;
      }
    }
  }
  if (type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return `${path} harus berupa objek`;
    }
    const record = value as Record<string, unknown>;
    const required = Array.isArray(schema.required) ? (schema.required as string[]) : [];
    const properties =
      schema.properties && typeof schema.properties === "object"
        ? (schema.properties as Record<string, JsonSchema>)
        : {};
    for (const key of required) {
      if (!(key in record)) return `${path}.${key} tidak ditemukan`;
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(record)) {
        if (!(key in properties)) return `${path}.${key} tidak dikenal`;
      }
    }
    for (const [key, childSchema] of Object.entries(properties)) {
      if (key in record) {
        const issue = validateValue(record[key], childSchema, `${path}.${key}`);
        if (issue) return issue;
      }
    }
  }
  return null;
}

function parseGeminiText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || !candidates.length) return null;
  const candidate = candidates[0] as {
    content?: { parts?: unknown[] };
    finishReason?: string;
  };
  if (candidate.finishReason === "SAFETY" || candidate.finishReason === "PROHIBITED_CONTENT") {
    throw new RefusalError("Permintaan ditolak oleh filter keamanan.");
  }
  const parts = candidate.content?.parts;
  if (!Array.isArray(parts)) return null;
  const textPart = parts.find(
    (part) => part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string",
  ) as { text: string } | undefined;
  return textPart?.text ?? null;
}

function friendlyError(error: unknown): string {
  if (error instanceof RefusalError) {
    return "AI menolak permintaan ini. Coba ubah topik atau kata-katanya.";
  }
  if (error instanceof GeminiRequestError) {
    console.error("[ai] Gemini API error", error.status, error.message);
    if (error.status === 400) {
      return "Format permintaan AI tidak diterima. Periksa prompt atau skema, lalu coba lagi.";
    }
    if (error.status === 401 || error.status === 403) {
      return "API key Gemini tidak valid atau akses API ditolak. Periksa Secret GEMINI_API_KEY dan akses Gemini API.";
    }
    if (error.status === 429) {
      return "Kuota atau batas permintaan Gemini sedang tercapai. Tunggu hingga kuota tersedia kembali.";
    }
    if (error.status >= 500) {
      return "Layanan Gemini sedang mengalami gangguan. Coba lagi beberapa saat.";
    }
    return "Gemini gagal memproses permintaan. Coba lagi.";
  }
  console.error("[ai] unexpected error", error);
  return "Terjadi kesalahan saat memproses hasil AI. Coba lagi.";
}

export async function runAiTask<T>(
  name: keyof typeof SCHEMAS,
  userPrompt: string,
  _effort: "low" | "medium" = "low",
): Promise<AiResult<T>> {
  try {
    // Read the binding passed by the Cloudflare Worker fetch handler; never expose it to the client.
    const env = getGeminiRuntimeEnv();
    const apiKey = env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return {
        ok: false,
        error: "Secret GEMINI_API_KEY belum dipasang di pengaturan server aplikasi.",
      };
    }

    const model = env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseJsonSchema: toGeminiSchema(SCHEMAS[name]),
          },
        }),
      },
    );

    const payload = (await response.json().catch(() => null)) as GeminiErrorPayload | null;
    if (!response.ok) {
      throw new GeminiRequestError(payload?.error?.message || `HTTP ${response.status}`, response.status);
    }
    const raw = parseGeminiText(payload);
    if (!raw) return { ok: false, error: "Gemini tidak mengembalikan hasil teks. Coba lagi." };

    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return { ok: false, error: "Gemini mengirim format JSON yang tidak valid. Silakan coba lagi." };
    }

    const validationError = validateValue(data, SCHEMAS[name]);
    if (validationError) {
      console.error("[ai] Gemini schema validation failed", name, validationError);
      return {
        ok: false,
        error: "Struktur hasil AI belum lengkap atau tidak sesuai. Coba ulangi proses.",
      };
    }
    return { ok: true, data: data as T };
  } catch (error) {
    return { ok: false, error: friendlyError(error) };
  }
}
