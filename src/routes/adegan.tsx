import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clapperboard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CopyButton,
  ConsistencyNote,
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
import { generateScenes } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { suggestSceneCount } from "@/lib/niches";
import { sceneTimeline } from "@/lib/story-consistency";
import { nicheOf, scenesInput, scriptToText, type Scene } from "@/lib/studio-types";

export const Route = createFileRoute("/adegan")({
  head: () => ({
    meta: [
      { title: "Story Scene Breakdown — Studio Konten AI" },
      {
        name: "description",
        content:
          "Pecah naskah video pendek menjadi adegan visual: shot, durasi, narasi, mood, dan transisi.",
      },
      { property: "og:title", content: "Story Scene Breakdown — Studio Konten AI" },
      { property: "og:description", content: "Storyboard teks siap produksi dari naskah kamu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Clapperboard}
        eyebrow="Langkah 03 · Adegan"
        title="Breakdown Adegan"
        description="Ubah naskah jadi storyboard teks: tiap adegan punya shot, durasi, visual, narasi, mood, dan transisi."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <SceneWorkspace />} />
    </>
  ),
});

const COUNTS = [
  { value: "0", label: "Otomatis sesuai durasi" },
  ...["4", "6", "8", "10", "12", "16", "20", "24", "30", "36"].map((v) => ({
    value: v,
    label: `${v} adegan`,
  })),
] as const satisfies readonly { value: string; label: string }[];
type Count = (typeof COUNTS)[number]["value"];
const STYLES = [
  "Sinematik realistis",
  "Dokumenter",
  "Anime",
  "Animasi 3D",
  "Ilustrasi flat",
  "Vlog POV",
] as const;

function SceneWorkspace() {
  const { active, updateActive, updateProject } = useStudio();
  const [scriptText, setScriptText] = useState(active?.script ? scriptToText(active.script) : "");
  const [count, setCount] = useState<Count>("0");
  const [style, setStyle] = useState<(typeof STYLES)[number]>(
    active?.nicheKey === "oren" ? "Animasi 3D" : "Sinematik realistis",
  );
  const { run, loading } = useAiAction(generateScenes, scenesInput);
  if (!active) return null;
  const title = active.script?.title ?? active.selectedIdea?.title ?? active.name;

  const generate = async () => {
    const res = await run({
      niche: nicheOf(active),
      title,
      scriptText,
      sceneCount: Number(count),
      targetDurationSec: active.targetDurationSec,
      visualStyle: style,
    });
    if (res) updateProject(active.id, { scenes: res.scenes, scenesReview: res.review });
  };
  const setScene = (i: number, patch: Partial<Scene>) =>
    updateActive((p) => ({ scenes: p.scenes.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  const total = active.scenes.reduce((a, s) => a + s.durationSec, 0);
  const timeline = sceneTimeline(active.scenes);
  const fmt = (t: number) => {
    const sec = Math.round((t % 60) * 10) / 10;
    return `${Math.floor(t / 60)}:${sec < 10 ? "0" : ""}${sec}`;
  };
  const imageOf = (n: number) => active.imagePrompts.find((p) => p.sceneNumber === n);
  const videoOf = (n: number) => active.videoPrompts.find((p) => p.sceneNumber === n);
  const voOf = (n: number) => active.voiceOver?.lines.filter((l) => l.sceneNumber === n) ?? [];
  const allText = active.scenes
    .map((s) =>
      [
        `ADEGAN ${s.number} (${s.durationSec} dtk · ${s.shotType})`,
        `Visual: ${s.visual}`,
        s.action && `Aksi: ${s.action}`,
        s.expression && `Ekspresi: ${s.expression}`,
        s.location && `Lokasi & suasana: ${s.location}`,
        s.continuity && `Kondisi akhir: ${s.continuity}`,
        `Narasi: ${s.narration}`,
        `Mood: ${s.mood} · Transisi: ${s.transition}`,
        imageOf(s.number) && `Prompt gambar: ${imageOf(s.number)?.prompt}`,
        videoOf(s.number) && `Prompt video: ${videoOf(s.number)?.prompt}`,
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n\n");

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <Panel title="Sumber: naskah">
          {!active.script && (
            <div className="mb-3">
              <NeedsPrevious
                text="Belum ada naskah. Tulis dengan AI, atau tempel naskahmu sendiri di bawah."
                to="/naskah"
                cta="Ke Naskah"
              />
            </div>
          )}
          <Textarea
            value={scriptText}
            onChange={(e) => setScriptText(e.target.value)}
            rows={10}
            placeholder="Tempel naskah di sini…"
            aria-label="Naskah sumber"
            className="font-mono text-xs"
          />
        </Panel>
        <Panel title="Pengaturan">
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">
              Target durasi proyek: {active.targetDurationSec} dtk · saran ±
              {suggestSceneCount(active.targetDurationSec)} adegan. Semua peristiwa penting dari
              awal sampai akhir tetap masuk.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah adegan">
                <SimpleSelect
                  value={count}
                  onChange={setCount}
                  options={COUNTS}
                  ariaLabel="Jumlah adegan"
                />
              </Field>
              <Field label="Gaya visual">
                <SimpleSelect
                  value={style}
                  onChange={setStyle}
                  options={STYLES}
                  ariaLabel="Gaya visual"
                />
              </Field>
            </div>
            <GenerateButton loading={loading} onClick={generate}>
              {active.scenes.length ? "Buat ulang adegan" : "Pecah jadi adegan"}
            </GenerateButton>
          </div>
        </Panel>
      </div>

      <div>
        {loading ? (
          <GeneratingSkeleton rows={5} />
        ) : active.scenes.length === 0 ? (
          <EmptyResult
            icon={Clapperboard}
            text="Adegan hasil AI akan muncul di sini sebagai storyboard yang bisa diedit."
          />
        ) : (
          <>
            <ConsistencyNote review={active.scenesReview} />
            <Panel
              title="Timeline"
              aside={
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    {active.scenes.length} adegan · {Math.round(total)}/{active.targetDurationSec}{" "}
                    dtk
                  </span>
                  <CopyButton text={allText} label="Salin semua" />
                </div>
              }
              className="mb-4"
            >
              <div className="flex h-10 overflow-hidden rounded-lg border border-border">
                {active.scenes.map((s, i) => (
                  <div
                    key={i}
                    style={{ flexGrow: Math.max(s.durationSec, 0.5) }}
                    className={
                      "grid place-items-center border-r border-background font-mono text-[11px] last:border-r-0 " +
                      (i % 2 ? "bg-primary/25" : "bg-primary/45")
                    }
                    title={`Adegan ${s.number}: ${s.durationSec} dtk`}
                  >
                    {s.number}
                  </div>
                ))}
              </div>
            </Panel>
            <ol className="space-y-3">
              {active.scenes.map((s, i) => (
                <li key={i} className="film-panel overflow-hidden">
                  <div className="sprocket h-2.5 bg-surface" />
                  <div className="grid gap-4 p-5 md:grid-cols-[90px_1fr]">
                    <div>
                      <p className="font-display text-5xl leading-none text-primary">
                        {String(s.number).padStart(2, "0")}
                      </p>
                      <div className="mt-2 flex items-center gap-1">
                        <Input
                          type="number"
                          min={0}
                          step={0.5}
                          value={s.durationSec}
                          onChange={(e) =>
                            setScene(i, { durationSec: Number(e.target.value) || 0 })
                          }
                          className="h-7 w-16 px-2 font-mono text-xs"
                          aria-label={`Durasi adegan ${s.number}`}
                        />
                        <span className="text-xs text-muted-foreground">dtk</span>
                      </div>
                      {timeline[i] && (
                        <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                          {fmt(timeline[i].start)}–{fmt(timeline[i].end)}
                        </p>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">{s.shotType}</Badge>
                        <Badge variant="secondary">{s.mood}</Badge>
                        <Badge variant="signal">→ {s.transition}</Badge>
                      </div>
                      <Field label="Visual">
                        <Textarea
                          value={s.visual}
                          onChange={(e) => setScene(i, { visual: e.target.value })}
                          rows={2}
                          className="[field-sizing:content]"
                        />
                      </Field>
                      <div className="grid gap-3 md:grid-cols-2">
                        <Field label="Aksi & gerakan">
                          <Textarea
                            value={s.action ?? ""}
                            onChange={(e) => setScene(i, { action: e.target.value })}
                            rows={2}
                            className="[field-sizing:content]"
                          />
                        </Field>
                        <Field label="Ekspresi">
                          <Textarea
                            value={s.expression ?? ""}
                            onChange={(e) => setScene(i, { expression: e.target.value })}
                            rows={2}
                            className="[field-sizing:content]"
                          />
                        </Field>
                      </div>
                      <Field label="Lokasi & suasana">
                        <Textarea
                          value={s.location ?? ""}
                          onChange={(e) => setScene(i, { location: e.target.value })}
                          rows={1}
                          className="[field-sizing:content]"
                        />
                      </Field>
                      <Field label="Kondisi akhir adegan (kontinuitas)">
                        <Textarea
                          value={s.continuity ?? ""}
                          onChange={(e) => setScene(i, { continuity: e.target.value })}
                          rows={1}
                          className="[field-sizing:content]"
                        />
                      </Field>
                      <Field label="Narasi / voice-over">
                        <Textarea
                          value={s.narration}
                          onChange={(e) => setScene(i, { narration: e.target.value })}
                          rows={2}
                          className="italic [field-sizing:content]"
                        />
                      </Field>
                      <SceneLinks
                        image={imageOf(s.number)?.prompt}
                        video={videoOf(s.number)?.prompt}
                        vo={voOf(s.number)
                          .map((l) => l.text)
                          .join(" ")}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
        <NextStep to="/prompt-gambar" label="Buat prompt gambar" ready={active.scenes.length > 0} />
      </div>
    </div>
  );
}

function SceneLinks({
  image,
  video,
  vo,
}: {
  image?: string | undefined;
  video?: string | undefined;
  vo?: string | undefined;
}) {
  const items = [
    { label: "Prompt gambar", text: image },
    { label: "Prompt video", text: video },
    { label: "Voice-over", text: vo },
  ].filter((x): x is { label: string; text: string } => !!x.text);
  if (!items.length)
    return (
      <p className="text-[11px] text-muted-foreground">
        Prompt gambar, prompt video, dan voice-over adegan ini muncul di sini setelah dibuat.
      </p>
    );
  return (
    <div className="space-y-2 rounded-lg border border-border bg-surface p-3">
      {items.map((x) => (
        <div key={x.label}>
          <div className="mb-0.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
              {x.label}
            </span>
            <CopyButton text={x.text} label="Salin" className="h-6 px-2 text-[11px]" />
          </div>
          <p className="whitespace-pre-wrap break-words font-mono text-[11px] text-muted-foreground">
            {x.text}
          </p>
        </div>
      ))}
    </div>
  );
}
