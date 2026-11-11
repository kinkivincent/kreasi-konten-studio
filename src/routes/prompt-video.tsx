import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Camera, Film, Move } from "lucide-react";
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
import { generateVideoPrompts } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { videoPromptsInput } from "@/lib/studio-types";

export const Route = createFileRoute("/prompt-video")({
  head: () => ({
    meta: [
      { title: "AI Video Motion Prompt Generator — Studio Konten AI" },
      {
        name: "description",
        content:
          "Buat prompt gerak kamera dan subjek untuk generator video AI (image-to-video) per adegan.",
      },
      { property: "og:title", content: "AI Video Motion Prompt Generator — Studio Konten AI" },
      {
        property: "og:description",
        content: "Prompt motion per adegan untuk Veo, Kling, Runway, Luma, dan lainnya.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Film}
        eyebrow="Langkah 05 · Prompt Video"
        title="Prompt Motion Video"
        description="Prompt gerakan kamera dan subjek per adegan, nyambung dengan prompt gambar sebagai frame pertama."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <VideoWorkspace />} />
    </>
  ),
});

const TOOLS = [
  "Generator video AI umum",
  "Google Veo",
  "Kling",
  "Runway",
  "Luma Dream Machine",
  "Hailuo / MiniMax",
] as const;

function VideoWorkspace() {
  const { active, updateActive } = useStudio();
  const [tool, setTool] = useState<(typeof TOOLS)[number]>("Generator video AI umum");
  const { run, loading } = useAiAction(generateVideoPrompts, videoPromptsInput);
  if (!active) return null;
  const title = active.script?.title ?? active.selectedIdea?.title ?? active.name;

  const generate = async () => {
    const res = await run({
      title,
      targetTool: tool,
      scenes: active.scenes.map(({ number, visual, narration, mood, shotType, durationSec }) => ({
        number,
        visual,
        narration,
        mood,
        shotType,
        durationSec,
      })),
      imagePrompts: active.imagePrompts.map((p) => ({
        sceneNumber: p.sceneNumber,
        prompt: p.prompt,
      })),
    });
    if (res) updateActive({ videoPrompts: res.prompts });
  };

  const all = active.videoPrompts
    .map((p) => `Adegan ${p.sceneNumber} (${p.durationSec} dtk):\n${p.prompt}`)
    .join("\n\n");
  const imageOf = (n: number) => active.imagePrompts.find((p) => p.sceneNumber === n);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <Panel title="Sumber">
          {active.scenes.length ? (
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>{active.scenes.length} adegan</li>
              <li>
                {active.imagePrompts.length
                  ? `${active.imagePrompts.length} prompt gambar sebagai frame awal`
                  : "Tanpa prompt gambar (opsional)"}
              </li>
            </ul>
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
            <Field label="Target generator video">
              <SimpleSelect
                value={tool}
                onChange={setTool}
                options={TOOLS}
                ariaLabel="Target generator video"
              />
            </Field>
            <GenerateButton loading={loading} onClick={generate} disabled={!active.scenes.length}>
              {active.videoPrompts.length ? "Buat ulang prompt" : "Buat prompt video"}
            </GenerateButton>
          </div>
        </Panel>
      </div>

      <div>
        {loading ? (
          <GeneratingSkeleton rows={5} />
        ) : active.videoPrompts.length === 0 ? (
          <EmptyResult icon={Film} text="Prompt motion per adegan akan muncul di sini." />
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <CopyButton text={all} label="Salin semua prompt" />
            </div>
            {active.videoPrompts.map((p, i) => (
              <article key={i} className="film-panel p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-2xl tracking-wide">
                    Adegan {String(p.sceneNumber).padStart(2, "0")}{" "}
                    <span className="font-mono text-sm text-muted-foreground">
                      · {p.durationSec} dtk
                    </span>
                  </h3>
                  <CopyButton text={p.prompt} label="Salin prompt" />
                </div>
                <p className="rounded-lg border border-border bg-surface p-3 font-mono text-[13px] leading-relaxed">
                  {p.prompt}
                </p>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <p className="flex items-start gap-2">
                    <Camera className="mt-0.5 size-3.5 shrink-0 text-primary" />{" "}
                    <span>
                      <span className="font-semibold">Kamera:</span> {p.cameraMovement}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Move className="mt-0.5 size-3.5 shrink-0 text-signal" />{" "}
                    <span>
                      <span className="font-semibold">Gerak subjek:</span> {p.subjectMotion}
                    </span>
                  </p>
                </div>
                {imageOf(p.sceneNumber) && (
                  <details className="mt-3 text-xs text-muted-foreground">
                    <summary className="cursor-pointer">Frame awal (prompt gambar)</summary>
                    <p className="mt-2 font-mono">{imageOf(p.sceneNumber)?.prompt}</p>
                  </details>
                )}
              </article>
            ))}
          </div>
        )}
        <NextStep
          to="/voice-over"
          label="Siapkan voice-over"
          ready={active.videoPrompts.length > 0}
        />
      </div>
    </div>
  );
}
