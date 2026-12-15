import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ImageIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  CopyButton,
  DemoNotice,
  EmptyResult,
  Field,
  GenerateButton,
  GeneratingSkeleton,
  NeedsPrevious,
  NextStep,
  PageHeader,
  Panel,
  ProjectWorkspace,
  SimpleSelect,
} from "@/components/studio/workspace";
import { useAiAction } from "@/hooks/use-ai-action";
import { generateImagePrompts } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { aspectOf, NICHES, OREN_CHARACTER_EN, usesOren } from "@/lib/niches";
import { ASPECT_RATIOS, imagePromptsInput, nicheOf, sceneForAi } from "@/lib/studio-types";

export const Route = createFileRoute("/prompt-gambar")({
  head: () => ({
    meta: [
      { title: "AI Image Prompt Generator — Studio Konten AI" },
      {
        name: "description",
        content:
          "Buat prompt gambar AI yang konsisten untuk setiap adegan video: Midjourney, Flux, Imagen, dan lainnya.",
      },
      { property: "og:title", content: "AI Image Prompt Generator — Studio Konten AI" },
      {
        property: "og:description",
        content: "Prompt gambar detail per adegan, lengkap dengan negative prompt.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={ImageIcon}
        eyebrow="Langkah 04 · Prompt Gambar"
        title="Prompt Gambar AI"
        description="Satu prompt per adegan dengan gaya dan karakter yang konsisten. Prompt ditulis dalam bahasa Inggris agar optimal di generator gambar."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <ImageWorkspace />} />
    </>
  ),
});

const STYLES = [
  "Cinematic photorealistic",
  "Documentary photography",
  "Anime, Studio Ghibli-inspired",
  "3D animated, Pixar-like",
  "Watercolor illustration",
  "Dark moody film noir",
] as const;

function ImageWorkspace() {
  const { active, updateActive, updateProject } = useStudio();
  const [style, setStyle] = useState<(typeof STYLES)[number]>(
    (active
      ? NICHES[active.nicheKey].defaultVisualStyle
      : "Cinematic photorealistic") as (typeof STYLES)[number],
  );
  const [ratio, setRatio] = useState<(typeof ASPECT_RATIOS)[number]>(
    aspectOf(active?.videoFormat ?? ""),
  );
  const [character, setCharacter] = useState("");
  const { run, loading } = useAiAction(generateImagePrompts, imagePromptsInput);
  if (!active) return null;
  const oren = usesOren(active.nicheKey, active.includeOren);
  const title = active.script?.title ?? active.selectedIdea?.title ?? active.name;

  const generate = async () => {
    const res = await run({
      niche: nicheOf(active),
      title,
      style,
      aspectRatio: ratio,
      character,
      scenes: active.scenes.map(sceneForAi),
    });
    if (res) updateProject(active.id, { imagePrompts: res.prompts });
  };

  const all = active.imagePrompts.map((p) => `Adegan ${p.sceneNumber}:\n${p.prompt}`).join("\n\n");
  const sceneOf = (n: number) => active.scenes.find((s) => s.number === n);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <Panel title="Sumber: adegan">
          {active.scenes.length ? (
            <p className="text-sm text-muted-foreground">
              {active.scenes.length} adegan dari “{title}” akan dibuatkan prompt.
            </p>
          ) : (
            <NeedsPrevious
              text="Belum ada adegan untuk proyek ini."
              to="/adegan"
              cta="Buat breakdown adegan"
            />
          )}
        </Panel>
        <Panel title="Pengaturan">
          <div className="space-y-4">
            <Field label="Gaya visual">
              <SimpleSelect
                value={style}
                onChange={setStyle}
                options={STYLES}
                ariaLabel="Gaya visual"
              />
            </Field>
            <Field label="Rasio aspek">
              <SimpleSelect
                value={ratio}
                onChange={setRatio}
                options={ASPECT_RATIOS}
                ariaLabel="Rasio aspek"
              />
            </Field>
            {oren ? (
              <Field label="Karakter terkunci: Oren" hint="Otomatis dimasukkan ke setiap prompt.">
                <p className="rounded-lg border border-oren/30 bg-oren/5 p-2.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
                  {OREN_CHARACTER_EN}
                </p>
              </Field>
            ) : (
              <Field
                label={
                  active.nicheKey === "mukbang"
                    ? "Host & meja makan (opsional)"
                    : "Karakter konsisten (opsional)"
                }
                hint="Deskripsi wajah/pakaian/peralatan agar sama di semua adegan."
              >
                <Input
                  value={character}
                  onChange={(e) => setCharacter(e.target.value)}
                  placeholder={
                    active.nicheKey === "mukbang"
                      ? "mis. host wanita 20-an, kaos hitam, meja kayu, mangkuk hitam"
                      : "mis. pria 30-an, kemeja batik biru, kacamata"
                  }
                />
              </Field>
            )}
            <GenerateButton loading={loading} onClick={generate} disabled={!active.scenes.length}>
              {active.imagePrompts.length ? "Buat ulang prompt" : "Buat prompt gambar"}
            </GenerateButton>
          </div>
        </Panel>
      </div>

      <div>
        {loading ? (
          <GeneratingSkeleton rows={5} />
        ) : active.imagePrompts.length === 0 ? (
          <EmptyResult
            icon={ImageIcon}
            text="Prompt gambar per adegan akan muncul di sini, siap disalin ke generator gambar."
          />
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <CopyButton text={all} label="Salin semua prompt" />
            </div>
            {active.imagePrompts.map((p, i) => (
              <article key={i} className="film-panel p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-2xl tracking-wide">
                    Adegan {String(p.sceneNumber).padStart(2, "0")}
                  </h3>
                  <CopyButton text={p.prompt} label="Salin prompt" />
                </div>
                {sceneOf(p.sceneNumber) && (
                  <p className="mb-3 text-xs text-muted-foreground">
                    {sceneOf(p.sceneNumber)?.visual}
                  </p>
                )}
                <p className="rounded-lg border border-border bg-surface p-3 font-mono text-[13px] leading-relaxed">
                  {p.prompt}
                </p>
                <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-destructive">Negative:</span>{" "}
                    <span className="font-mono">{p.negativePrompt}</span>
                  </p>
                  <CopyButton text={p.negativePrompt} label="Salin negative" />
                </div>
                <p className="mt-2 text-xs text-signal">{p.styleNotes}</p>
              </article>
            ))}
          </div>
        )}
        <NextStep
          to="/prompt-video"
          label="Buat prompt video"
          ready={active.imagePrompts.length > 0}
        />
      </div>
    </div>
  );
}
