/** Server-only bridge for Cloudflare Worker environment bindings. */
export type GeminiRuntimeEnv = {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
};

let runtimeEnv: GeminiRuntimeEnv = {};

/** Called by src/server.ts for every Worker request. Only Gemini settings are copied. */
export function setGeminiRuntimeEnv(bindings: unknown): void {
  const source =
    bindings && typeof bindings === "object" ? (bindings as Record<string, unknown>) : {};

  runtimeEnv = {
    GEMINI_API_KEY: typeof source.GEMINI_API_KEY === "string" ? source.GEMINI_API_KEY : undefined,
    GEMINI_MODEL: typeof source.GEMINI_MODEL === "string" ? source.GEMINI_MODEL : undefined,
  };
}

export function getGeminiRuntimeEnv(): GeminiRuntimeEnv {
  return runtimeEnv;
}
