import { afterEach, describe, expect, it, vi } from "vitest";
import { getGeminiRuntimeEnv, setGeminiRuntimeEnv } from "../lib/gemini-env.server";
import { runAiTask } from "../lib/ai-tasks.server";

const originalEnv = getGeminiRuntimeEnv();

afterEach(() => {
  vi.unstubAllGlobals();
  setGeminiRuntimeEnv(originalEnv);
});

describe("runAiTask Gemini integration", () => {
  it("returns a clear error when the server secret is missing", async () => {
    setGeminiRuntimeEnv({});
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await runAiTask("ideas", "buat ide");

    expect(result).toEqual({
      ok: false,
      error: "Secret GEMINI_API_KEY belum dipasang di pengaturan server aplikasi.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a server-side Gemini request using responseJsonSchema", async () => {
    setGeminiRuntimeEnv({ GEMINI_API_KEY: "test-secret" });
    const ideas = { ideas: [] };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify(ideas) }] } }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await runAiTask("ideas", "buat ide");

    expect(result).toEqual({ ok: true, data: ideas });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("models/gemini-3.1-flash-lite:generateContent");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("test-secret");
    expect(String(init.body)).toContain("responseJsonSchema");
    expect(String(init.body)).not.toContain("test-secret");
  });

  it("rejects incomplete JSON that does not match the task schema", async () => {
    setGeminiRuntimeEnv({ GEMINI_API_KEY: "test-secret" });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ ideas: [{ title: "judul" }] }) }] } }],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await runAiTask("ideas", "buat ide");

    expect(result).toEqual({
      ok: false,
      error: "Struktur hasil AI belum lengkap atau tidak sesuai. Coba ulangi proses.",
    });
  });

  it("maps Gemini quota responses to a clear message", async () => {
    setGeminiRuntimeEnv({ GEMINI_API_KEY: "test-secret" });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "quota exceeded" } }), { status: 429 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await runAiTask("ideas", "buat ide");

    expect(result).toEqual({
      ok: false,
      error: "Kuota atau batas permintaan Gemini sedang tercapai. Tunggu hingga kuota tersedia kembali.",
    });
  });
});
