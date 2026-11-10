import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import type { ZodType } from "zod";
import type { AiResult } from "@/lib/studio-types";

/** Runs one AI server function with client-side validation, loading state and Indonesian error toasts. */
export function useAiAction<TIn, TOut>(
  fn: (opts: { data: TIn }) => Promise<AiResult<TOut>>,
  schema: ZodType<TIn>,
) {
  const call = useServerFn(fn);
  const [loading, setLoading] = useState(false);

  async function run(input: TIn): Promise<TOut | null> {
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Input belum lengkap");
      return null;
    }
    setLoading(true);
    try {
      const res = await call({ data: parsed.data });
      if (!res.ok) {
        toast.error(res.error);
        return null;
      }
      toast.success("Hasil AI siap");
      return res.data;
    } catch (error) {
      console.error(error);
      toast.error("Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { run, loading };
}
