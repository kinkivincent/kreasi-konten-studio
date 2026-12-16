import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, ImagePlus, MonitorPlay, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  CopyButton,
  DemoNotice,
  Field,
  GenerateButton,
  GeneratingSkeleton,
  PageHeader,
  Panel,
  ProjectWorkspace,
  SimpleSelect,
} from "@/components/studio/workspace";
import {
  ThumbnailCanvas,
  safeHex,
  type ThumbDesign,
  type ThumbLayout,
  type ThumbnailCanvasHandle,
} from "@/components/studio/ThumbnailCanvas";
import { useAiAction } from "@/hooks/use-ai-action";
import { generateThumbnails } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { slugify } from "@/lib/export";
import { nicheOf, thumbnailInput, type ThumbnailConcept } from "@/lib/studio-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/thumbnail")({
  head: () => ({
    meta: [
      { title: "YouTube Thumbnail Creator — Studio Konten AI" },
      {
        name: "description",
        content:
          "Dapatkan konsep thumbnail YouTube dari AI, lalu susun teks overlay di atas gambar dan unduh PNG 1280×720.",
      },
      { property: "og:title", content: "YouTube Thumbnail Creator — Studio Konten AI" },
      {
        property: "og:description",
        content: "Konsep thumbnail AI + editor teks overlay dengan unduhan PNG.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={MonitorPlay}
        eyebrow="Publikasi"
        title="Thumbnail Creator"
        description="AI memberi konsep, headline, palet, dan prompt gambar latar. Susun di editor lalu unduh PNG 1280×720."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <ThumbWorkspace />} />
    </>
  ),
});

const STYLES = [
  "Kontras tinggi ekspresif",
  "Minimalis bersih",
  "Dokumenter misterius",
  "Ceria & colorful",
  "Sinematik gelap",
] as const;
const LAYOUTS: readonly { value: ThumbLayout; label: string }[] = [
  { value: "kiri", label: "Teks kiri" },
  { value: "tengah", label: "Teks tengah" },
  { value: "kanan", label: "Teks kanan" },
];

const DEFAULT_PALETTE: [string, string, string] = ["#1a1410", "#c2410c", "#fde047"];

function ThumbWorkspace() {
  const { active, updateActive, updateProject } = useStudio();
  const [title, setTitle] = useState(active?.script?.title ?? active?.selectedIdea?.title ?? "");
  const [summary, setSummary] = useState(active?.selectedIdea?.angle ?? "");
  const [style, setStyle] = useState<(typeof STYLES)[number]>("Kontras tinggi ekspresif");
  const [selected, setSelected] = useState(0);
  const [design, setDesign] = useState<ThumbDesign>(() =>
    fromConcept(active?.thumbnails[0], title),
  );
  const canvas = useRef<ThumbnailCanvasHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { run, loading } = useAiAction(generateThumbnails, thumbnailInput);
  if (!active) return null;

  const generate = async () => {
    const res = await run({ niche: nicheOf(active), title, summary, style });
    if (res) {
      updateProject(active.id, { thumbnails: res.concepts });
      setSelected(0);
      setDesign((d) => ({ ...fromConcept(res.concepts[0], title), bgImage: d.bgImage }));
    }
  };

  const pick = (i: number) => {
    setSelected(i);
    setDesign((d) => ({
      ...fromConcept(active.thumbnails[i], title),
      bgImage: d.bgImage,
      layout: d.layout,
      fontScale: d.fontScale,
      darken: d.darken,
    }));
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pilih file gambar");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Maksimal 8 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setDesign((d) => ({ ...d, bgImage: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const concept = active.thumbnails[selected];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Panel title="Konsep dari AI" className="h-fit">
          <div className="space-y-4">
            <Field label="Judul video">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Ringkasan (opsional)">
              <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} />
            </Field>
            <Field label="Gaya">
              <SimpleSelect
                value={style}
                onChange={setStyle}
                options={STYLES}
                ariaLabel="Gaya thumbnail"
              />
            </Field>
            <GenerateButton loading={loading} onClick={generate}>
              {active.thumbnails.length ? "Buat ulang konsep" : "Buat 4 konsep"}
            </GenerateButton>
          </div>
        </Panel>

        <Panel
          title="Editor"
          aside={
            <Button
              variant="hero"
              size="sm"
              onClick={() =>
                canvas.current?.download(`thumbnail-${slugify(title || active.name)}.png`)
              }
            >
              <Download /> Unduh PNG
            </Button>
          }
        >
          <ThumbnailCanvas ref={canvas} design={design} />
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Headline">
              <Input
                value={design.headline}
                onChange={(e) => setDesign({ ...design, headline: e.target.value })}
              />
            </Field>
            <Field label="Subteks">
              <Input
                value={design.subtext}
                onChange={(e) => setDesign({ ...design, subtext: e.target.value })}
                placeholder="opsional"
              />
            </Field>
            <Field label="Posisi teks">
              <SimpleSelect<ThumbLayout>
                value={design.layout}
                onChange={(v) => setDesign({ ...design, layout: v })}
                options={LAYOUTS}
                ariaLabel="Posisi teks"
              />
            </Field>
            <Field
              label="Gambar latar"
              hint="Pakai gambar dari generator gambar kamu, atau biarkan gradasi palet."
            >
              <div className="flex gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
                <Button variant="glass" size="sm" onClick={() => fileRef.current?.click()}>
                  <ImagePlus /> Unggah
                </Button>
                {design.bgImage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDesign({ ...design, bgImage: null })}
                  >
                    <X /> Hapus
                  </Button>
                )}
              </div>
            </Field>
            <Field label={`Ukuran teks · ${Math.round(design.fontScale * 100)}%`}>
              <Slider
                min={0.5}
                max={1.5}
                step={0.05}
                value={[design.fontScale]}
                onValueChange={([v]) => setDesign({ ...design, fontScale: v ?? 1 })}
                aria-label="Ukuran teks"
              />
            </Field>
            <Field label={`Gelapkan latar · ${Math.round(design.darken * 100)}%`}>
              <Slider
                min={0}
                max={0.9}
                step={0.05}
                value={[design.darken]}
                onValueChange={([v]) => setDesign({ ...design, darken: v ?? 0.5 })}
                aria-label="Gelapkan latar"
              />
            </Field>
          </div>
        </Panel>
      </div>

      {loading ? (
        <GeneratingSkeleton rows={2} />
      ) : (
        active.thumbnails.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {active.thumbnails.map((c, i) => (
              <button
                key={i}
                onClick={() => pick(i)}
                className={cn(
                  "film-panel p-4 text-left transition-colors",
                  i === selected ? "border-primary/70 shadow-glow" : "hover:border-primary/40",
                )}
              >
                <div className="mb-2 flex gap-1">
                  {c.colorPalette.slice(0, 3).map((col, j) => (
                    <span
                      key={j}
                      className="size-5 rounded-full border border-border"
                      style={{ backgroundColor: safeHex(col, "#333333") }}
                    />
                  ))}
                </div>
                <p className="font-display text-2xl leading-tight tracking-wide">{c.headline}</p>
                {c.subtext && <p className="text-xs font-semibold text-primary">{c.subtext}</p>}
                <p className="mt-2 text-xs text-muted-foreground">{c.composition}</p>
                <p className="mt-1 text-[11px] text-signal">Emosi: {c.emotion}</p>
              </button>
            ))}
          </div>
        )
      )}
      {concept && !loading && (
        <Panel title="Prompt gambar latar" aside={<CopyButton text={concept.imagePrompt} />}>
          <p className="font-mono text-[13px] leading-relaxed">{concept.imagePrompt}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Buat gambarnya di generator gambar favoritmu, lalu unggah ke editor di atas.
          </p>
        </Panel>
      )}
    </div>
  );
}

function fromConcept(c: ThumbnailConcept | undefined, fallbackTitle: string): ThumbDesign {
  return {
    headline: c?.headline ?? (fallbackTitle.split(" ").slice(0, 4).join(" ") || "JUDUL VIDEO"),
    subtext: c?.subtext ?? "",
    palette: [
      safeHex(c?.colorPalette[0], DEFAULT_PALETTE[0]),
      safeHex(c?.colorPalette[1], DEFAULT_PALETTE[1]),
      safeHex(c?.colorPalette[2], DEFAULT_PALETTE[2]),
    ],
    bgImage: null,
    layout: "kiri",
    fontScale: 1,
    darken: 0.55,
  };
}
