import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Flame, Lightbulb, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DemoNotice,
  EmptyResult,
  Field,
  GenerateButton,
  GeneratingSkeleton,
  NextStep,
  PageHeader,
  Panel,
  ProjectWorkspace,
  SimpleSelect,
} from "@/components/studio/workspace";
import { useAiAction } from "@/hooks/use-ai-action";
import { generateIdeas } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { ideasInput, PLATFORMS, type Idea } from "@/lib/studio-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ide")({
  head: () => ({
    meta: [
      { title: "Generator Ide Konten Viral — Studio Konten AI" },
      {
        name: "description",
        content:
          "Buat ide konten viral untuk YouTube Shorts, TikTok, dan Reels sesuai niche dan audiens dengan AI.",
      },
      { property: "og:title", content: "Generator Ide Konten Viral — Studio Konten AI" },
      {
        property: "og:description",
        content: "Ide konten berpotensi viral lengkap dengan hook, angle, dan skor viral.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Lightbulb}
        eyebrow="Langkah 01 · Ide"
        title="Generator Ide Viral"
        description="Tentukan niche dan audiens, lalu pilih satu ide untuk diproduksi. Ide terpilih otomatis jadi bahan naskah."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <IdeaWorkspace />} />
    </>
  ),
});

const COUNTS = ["3", "5", "8", "10"] as const;

function IdeaWorkspace() {
  const { active, updateActive } = useStudio();
  const [niche, setNiche] = useState(active?.niche ?? "");
  const [audience, setAudience] = useState("");
  const [platform, setPlatform] = useState<(typeof PLATFORMS)[number]>("YouTube Shorts");
  const [tone, setTone] = useState("");
  const [count, setCount] = useState<(typeof COUNTS)[number]>("5");
  const [manual, setManual] = useState({ title: "", hook: "", angle: "" });
  const { run, loading } = useAiAction(generateIdeas, ideasInput);
  if (!active) return null;

  const generate = async () => {
    const res = await run({ niche, audience, platform, tone, count: Number(count) });
    if (res) updateActive({ ideas: res.ideas, niche: niche || active.niche });
  };

  const select = (idea: Idea) => updateActive({ selectedIdea: idea });
  const isSelected = (idea: Idea) =>
    active.selectedIdea?.title === idea.title && active.selectedIdea.hook === idea.hook;

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <Panel title="Brief">
          <div className="space-y-4">
            <Field label="Niche / topik">
              <Input
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="mis. sejarah Indonesia, finansial anak muda"
              />
            </Field>
            <Field label="Target penonton">
              <Input
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="mis. mahasiswa 18–24, pekerja kantoran"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Platform">
                <SimpleSelect
                  value={platform}
                  onChange={setPlatform}
                  options={PLATFORMS}
                  ariaLabel="Platform"
                />
              </Field>
              <Field label="Jumlah ide">
                <SimpleSelect
                  value={count}
                  onChange={setCount}
                  options={COUNTS}
                  ariaLabel="Jumlah ide"
                />
              </Field>
            </div>
            <Field label="Tone (opsional)">
              <Input
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                placeholder="mis. lucu, misterius, edukatif"
              />
            </Field>
            <GenerateButton loading={loading} onClick={generate}>
              Buat ide viral
            </GenerateButton>
          </div>
        </Panel>
        <Panel title="Atau tulis ide sendiri">
          <div className="space-y-3">
            <Input
              value={manual.title}
              onChange={(e) => setManual({ ...manual, title: e.target.value })}
              placeholder="Judul ide"
              aria-label="Judul ide"
            />
            <Input
              value={manual.hook}
              onChange={(e) => setManual({ ...manual, hook: e.target.value })}
              placeholder="Hook pembuka"
              aria-label="Hook pembuka"
            />
            <Textarea
              value={manual.angle}
              onChange={(e) => setManual({ ...manual, angle: e.target.value })}
              placeholder="Angle / sudut cerita"
              aria-label="Angle"
              rows={3}
            />
            <Button
              variant="glass"
              className="w-full"
              disabled={manual.title.trim().length < 3}
              onClick={() =>
                select({
                  ...manual,
                  format: "Manual",
                  targetEmotion: "-",
                  viralScore: 0,
                  reason: "Ide ditulis manual.",
                })
              }
            >
              <PenLine /> Gunakan ide ini
            </Button>
          </div>
        </Panel>
      </div>

      <div>
        {loading ? (
          <GeneratingSkeleton rows={Number(count) > 5 ? 5 : 4} />
        ) : active.ideas.length === 0 ? (
          <EmptyResult
            icon={Lightbulb}
            text="Isi brief di samping lalu tekan “Buat ide viral”. Ide dari AI akan muncul di sini."
          />
        ) : (
          <ul className="space-y-3">
            {active.ideas.map((idea, i) => (
              <li
                key={i}
                className={cn(
                  "film-panel p-5 transition-colors",
                  isSelected(idea) && "border-primary/70 shadow-glow",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{idea.format}</Badge>
                      <Badge variant="secondary">{idea.targetEmotion}</Badge>
                    </div>
                    <h3 className="text-lg font-bold leading-snug">{idea.title}</h3>
                  </div>
                  <div className="text-right">
                    <span className="flex items-center gap-1 font-display text-3xl leading-none text-primary">
                      <Flame className="size-5" /> {idea.viralScore}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      skor viral
                    </span>
                  </div>
                </div>
                <p className="mt-3 border-l-2 border-primary pl-3 text-sm italic">“{idea.hook}”</p>
                <p className="mt-3 text-sm text-muted-foreground">{idea.angle}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">Kenapa viral:</span> {idea.reason}
                </p>
                <div className="mt-4 flex justify-end">
                  <Button
                    variant={isSelected(idea) ? "hero" : "glass"}
                    size="sm"
                    onClick={() => select(idea)}
                  >
                    {isSelected(idea) ? "Ide terpilih" : "Pilih ide ini"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {active.selectedIdea && !active.ideas.some(isSelected) && (
          <Panel title="Ide terpilih" className="mt-4">
            <p className="font-semibold">{active.selectedIdea.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{active.selectedIdea.hook}</p>
          </Panel>
        )}
        <NextStep to="/naskah" label="Tulis naskah" ready={!!active.selectedIdea} />
      </div>
    </div>
  );
}
