import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Flame, FolderPlus, History, Lightbulb, PenLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ConsistencyNote,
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
import {
  AUTO_THEME,
  DEFAULT_IDEA_COUNT,
  DURATION_OPTIONS,
  IDEA_COUNTS,
  NICHE_KEYS,
  NICHES,
  OREN_TRAITS_ID,
  VIDEO_FORMATS,
  historyForPrompt,
  type NicheKey,
  type VideoFormat,
} from "@/lib/niches";
import { ideasInput, nicheOf, STORY_MODES, type Idea } from "@/lib/studio-types";
import { ideaGaps } from "@/lib/story-consistency";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ide")({
  head: () => ({
    meta: [
      { title: "AI Story Director — Studio Konten AI" },
      {
        name: "description",
        content:
          "Buat ide cerita Oren Shorts dan konten Mukbang Studio: premis, hook, konflik, alur awal-tengah-akhir, dan ending.",
      },
      { property: "og:title", content: "AI Story Director — Studio Konten AI" },
      {
        property: "og:description",
        content: "Ide cerita per niche dengan anti-pengulangan dari riwayat proyek.",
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
        title="AI Story Director"
        description="Pilih niche, tema, jumlah ide, durasi, dan format. AI membuat ide lengkap dengan premis, konflik, dan alur—dan menghindari cerita yang sudah pernah dibuat."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <IdeaWorkspace />} />
    </>
  ),
});

const STORY_MODE_LABELS = [
  { value: "mandiri", label: "Cerita mandiri" },
  { value: "bersambung", label: "Cerita bersambung" },
] as const satisfies readonly { value: (typeof STORY_MODES)[number]; label: string }[];

function IdeaWorkspace() {
  const { active, projects, updateActive, updateProject, createProjectFromIdea } = useStudio();
  const [topic, setTopic] = useState(active?.niche ?? "");
  const [theme, setTheme] = useState<string>(AUTO_THEME);
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("");
  const [count, setCount] = useState<(typeof IDEA_COUNTS)[number]>(
    String(DEFAULT_IDEA_COUNT) as "3",
  );
  const [storyMode, setStoryMode] = useState<(typeof STORY_MODES)[number]>("mandiri");
  const [manual, setManual] = useState({ title: "", hook: "", angle: "" });
  const { run, loading } = useAiAction(generateIdeas, ideasInput);
  if (!active) return null;

  const nicheKey = active.nicheKey;
  const info = NICHES[nicheKey];
  const nicheLocked = !!active.selectedIdea;
  const pastHistory = historyForPrompt(projects, nicheKey, active.id);
  const currentIdeas = active.ideas.map((i) => ({
    title: i.title,
    premise: [i.premise || i.angle, i.conflict].filter(Boolean).join(" — "),
  }));
  const history = [...currentIdeas, ...pastHistory]
    .filter((h, i, a) => a.findIndex((x) => x.title === h.title) === i)
    .slice(0, 40);

  const changeNiche = (key: NicheKey) => {
    if (key === nicheKey) return;
    if (
      active.ideas.length &&
      !window.confirm("Ganti niche akan menghapus ide yang sudah ada. Lanjutkan?")
    )
      return;
    updateActive({ nicheKey: key, includeOren: false, ideas: [], ideasReview: undefined });
    setTheme(AUTO_THEME);
  };

  const generate = async () => {
    const res = await run({
      niche: nicheOf(active),
      topic,
      theme: nicheKey === "lainnya" ? "" : theme,
      audience,
      format: (VIDEO_FORMATS as readonly string[]).includes(active.videoFormat)
        ? (active.videoFormat as VideoFormat)
        : "YouTube Shorts 9:16",
      tone,
      count: Number(count),
      durationSec: active.targetDurationSec,
      storyMode,
      history,
    });
    if (res)
      updateProject(active.id, {
        ideas: res.ideas,
        ideasReview: res.review,
        niche: topic || active.niche,
      });
  };

  const select = (idea: Idea) => updateActive({ selectedIdea: idea });
  const isSelected = (idea: Idea) =>
    active.selectedIdea?.title === idea.title && active.selectedIdea.hook === idea.hook;
  const spinOff = (idea: Idea) => {
    createProjectFromIdea(active, idea);
    toast.success(`Proyek baru dibuat: “${idea.title}”`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      <div className="space-y-6">
        <Panel title="Brief cerita">
          <div className="space-y-4">
            <Field
              label="Niche proyek ini"
              hint={
                nicheLocked
                  ? "Ide sudah dipilih. Untuk niche lain, buat proyek baru."
                  : "Bisa diganti selama belum ada ide terpilih."
              }
            >
              <div role="radiogroup" aria-label="Niche" className="grid grid-cols-3 gap-1.5">
                {NICHE_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={nicheKey === k}
                    disabled={nicheLocked && nicheKey !== k}
                    onClick={() => changeNiche(k)}
                    className={cn(
                      "rounded-md border px-2 py-2 text-xs font-semibold transition-colors disabled:opacity-40",
                      nicheKey === k
                        ? k === "oren"
                          ? "border-oren bg-oren/15 text-oren"
                          : k === "mukbang"
                            ? "border-mukbang bg-mukbang/15 text-mukbang"
                            : "border-primary bg-primary/15 text-primary"
                        : "border-border bg-surface text-muted-foreground",
                    )}
                  >
                    {NICHES[k].label}
                  </button>
                ))}
              </div>
            </Field>

            {nicheKey === "oren" && (
              <div className="rounded-lg border border-oren/30 bg-oren/5 p-3 text-xs">
                <p className="mb-1 font-semibold text-oren">Karakter tetap: Oren</p>
                <ul className="list-inside list-disc space-y-0.5 text-muted-foreground">
                  {OREN_TRAITS_ID.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
            {nicheKey === "mukbang" && (
              <label className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3 text-sm">
                <Switch
                  checked={active.includeOren}
                  onCheckedChange={(v) => updateActive({ includeOren: v })}
                  disabled={nicheLocked}
                  aria-label="Libatkan Oren"
                />
                <span>
                  <span className="font-semibold">Libatkan karakter Oren</span>
                  <span className="block text-xs text-muted-foreground">
                    {active.includeOren
                      ? "Oren akan jadi pemeran mukbang."
                      : "Mati: Mukbang tidak memakai karakter Oren."}
                  </span>
                </span>
              </label>
            )}

            {nicheKey === "lainnya" ? (
              <Field label="Niche / topik">
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="mis. sejarah Indonesia, finansial anak muda"
                />
              </Field>
            ) : (
              <>
                <Field label="Tema">
                  <SimpleSelect
                    value={theme}
                    onChange={setTheme}
                    options={[AUTO_THEME, ...info.themes]}
                    ariaLabel="Tema"
                  />
                </Field>
                <Field label="Fokus topik (opsional)">
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder={
                      nicheKey === "oren" ? "mis. Oren di kantor" : "mis. jajanan pasar malam"
                    }
                  />
                </Field>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Field label="Jumlah ide">
                <SimpleSelect
                  value={count}
                  onChange={setCount}
                  options={IDEA_COUNTS}
                  ariaLabel="Jumlah ide"
                />
              </Field>
              <Field label="Durasi video">
                <SimpleSelect
                  value={
                    (DURATION_OPTIONS.find((d) => Number(d.value) === active.targetDurationSec)
                      ?.value ?? "60") as (typeof DURATION_OPTIONS)[number]["value"]
                  }
                  onChange={(v) => updateActive({ targetDurationSec: Number(v) })}
                  options={DURATION_OPTIONS}
                  ariaLabel="Durasi video"
                />
              </Field>
              <Field label="Format">
                <SimpleSelect
                  value={
                    ((VIDEO_FORMATS as readonly string[]).includes(active.videoFormat)
                      ? active.videoFormat
                      : "YouTube Shorts 9:16") as VideoFormat
                  }
                  onChange={(v) => updateActive({ videoFormat: v })}
                  options={VIDEO_FORMATS}
                  ariaLabel="Format video"
                />
              </Field>
              <Field label="Jenis cerita">
                <SimpleSelect
                  value={storyMode}
                  onChange={setStoryMode}
                  options={STORY_MODE_LABELS}
                  ariaLabel="Jenis cerita"
                />
              </Field>
            </div>
            <Field label="Target penonton (opsional)">
              <Input
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="mis. anak-anak & keluarga, pecinta kuliner"
              />
            </Field>
            <Field label="Tone (opsional)">
              <Input
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                placeholder="mis. lucu, haru, menegangkan"
              />
            </Field>
            <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-2.5 text-xs text-muted-foreground">
              <History className="mt-0.5 size-3.5 shrink-0" />
              {history.length
                ? `Anti-pengulangan aktif: AI menghindari ${history.length} cerita dari riwayat ${info.label}.`
                : `Belum ada riwayat ${info.label}. Riwayat dipakai untuk menghindari cerita yang sama.`}
            </p>
            <GenerateButton loading={loading} onClick={generate}>
              Buat {count} ide {nicheKey === "lainnya" ? "konten" : "cerita"}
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
              placeholder="Premis / sudut cerita"
              aria-label="Premis"
              rows={3}
            />
            <Button
              variant="glass"
              className="w-full"
              disabled={manual.title.trim().length < 3}
              onClick={() =>
                select({
                  ...manual,
                  premise: manual.angle,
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
          <GeneratingSkeleton rows={Math.min(Number(count), 4)} />
        ) : active.ideas.length === 0 ? (
          <EmptyResult
            icon={Lightbulb}
            text="Isi brief di samping lalu tekan tombol buat. Ide dari AI akan muncul di sini."
          />
        ) : (
          <>
            <ConsistencyNote review={active.ideasReview} />
            {active.ideas.length > 1 && (
              <p className="mb-3 text-xs text-muted-foreground">
                Pilih satu ide untuk proyek ini, atau jadikan ide lain proyek baru agar bisa
                memproduksi beberapa cerita sekaligus.
              </p>
            )}
            <ul className="space-y-3">
              {active.ideas.map((idea, i) => (
                <IdeaCard
                  key={i}
                  idea={idea}
                  selected={isSelected(idea)}
                  onSelect={() => select(idea)}
                  onSpinOff={() => spinOff(idea)}
                />
              ))}
            </ul>
          </>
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

function IdeaCard({
  idea,
  selected,
  onSelect,
  onSpinOff,
}: {
  idea: Idea;
  selected: boolean;
  onSelect: () => void;
  onSpinOff: () => void;
}) {
  const arc = [
    { label: "Awal", text: idea.beginning },
    { label: "Perkembangan", text: idea.middle },
    { label: "Klimaks", text: idea.climax },
    { label: "Akhir", text: idea.end },
  ].filter((a) => a.text);
  // Only ideas made by the Story Director carry an arc; manual/older ideas are not flagged.
  const gaps = idea.beginning !== undefined ? ideaGaps(idea) : [];
  return (
    <li
      className={cn(
        "film-panel p-5 transition-colors",
        selected && "border-primary/70 shadow-glow",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            {idea.theme && <Badge variant="signal">{idea.theme}</Badge>}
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
      <p className="mt-3 text-sm">{idea.premise || idea.angle}</p>
      <p className="mt-3 border-l-2 border-primary pl-3 text-sm italic">“{idea.hook}”</p>
      {idea.conflict && (
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">Konflik:</span> {idea.conflict}
        </p>
      )}
      {arc.length > 0 && (
        <ol
          className={cn(
            "mt-3 grid gap-2 sm:grid-cols-2",
            arc.length === 3 && "lg:grid-cols-3",
            arc.length === 4 && "lg:grid-cols-4",
          )}
        >
          {arc.map((a) => (
            <li key={a.label} className="rounded-lg border border-border bg-surface p-2.5 text-xs">
              <span className="mb-0.5 block font-mono text-[10px] uppercase tracking-wider text-primary">
                {a.label}
              </span>
              <span className="text-muted-foreground">{a.text}</span>
            </li>
          ))}
        </ol>
      )}
      {idea.resolution && (
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-semibold text-success">Konflik selesai:</span> {idea.resolution}
        </p>
      )}
      {idea.continuityNotes && (
        <p className="mt-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Harus tetap konsisten:</span>{" "}
          {idea.continuityNotes}
        </p>
      )}
      {gaps.length > 0 && (
        <p className="mt-2 text-xs text-destructive">
          Belum lengkap: {gaps.join(", ")}. Coba buat ulang.
        </p>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">Potensi menarik penonton:</span>{" "}
        {idea.reason}
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onSpinOff}>
          <FolderPlus /> Jadikan proyek baru
        </Button>
        <Button variant={selected ? "hero" : "glass"} size="sm" onClick={onSelect}>
          {selected ? "Ide terpilih" : "Pilih untuk proyek ini"}
        </Button>
      </div>
    </li>
  );
}
