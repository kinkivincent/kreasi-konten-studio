/* eslint-disable prettier/prettier */
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, ScrollText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { generateScript } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { DURATION_OPTIONS } from "@/lib/niches";
import { generateHookCandidates, scoreHook, type HookCandidate } from "@/lib/content-quality";
import {
  ideaForAi,
  nicheOf,
  scriptInput,
  scriptToText,
  type Script,
  type ScriptSegment,
} from "@/lib/studio-types";

export const Route = createFileRoute("/naskah")({
  head: () => ({
    meta: [
      { title: "AI Script Generator YouTube Shorts — Studio Konten AI" },
      {
        name: "description",
        content:
          "Tulis naskah YouTube Shorts berbahasa Indonesia dengan hook kuat, segmen bertiming, dan CTA.",
      },
      { property: "og:title", content: "AI Script Generator YouTube Shorts — Studio Konten AI" },
      { property: "og:description", content: "Naskah Shorts siap rekam, bisa diedit langsung." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={ScrollText}
        eyebrow="Langkah 02 · Naskah"
        title="Naskah YouTube Shorts"
        description="AI menulis naskah dari ide terpilih. Semua bagian bisa kamu edit langsung—perubahan tersimpan otomatis."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <ScriptWorkspace />} />
    </>
  ),
});

const DURATIONS = DURATION_OPTIONS;
type Duration = (typeof DURATIONS)[number]["value"];

const STYLES = [
  "Storytelling cepat",
  "Edukatif santai",
  "Misteri & suspense",
  "Komedi ringan",
  "Motivasi",
  "Dokumenter",
] as const;

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

function ScriptWorkspace() {
  const { active, updateActive, updateProject } = useStudio();
  const [duration, setDurationState] = useState<Duration>(
    (DURATIONS.find((d) => Number(d.value) === active?.targetDurationSec)?.value ??
      "60") as Duration,
  );
  const [style, setStyle] = useState<(typeof STYLES)[number]>("Storytelling cepat");
  const [notes, setNotes] = useState("");
  const [hookCandidates, setHookCandidates] = useState<HookCandidate[]>([]);
  const { run, loading } = useAiAction(generateScript, scriptInput);
  if (!active) return null;
  const setDuration = (v: Duration) => {
    setDurationState(v);
    updateActive({ targetDurationSec: Number(v) });
  };
  const idea = active.selectedIdea;
  const script = active.script;

  const generate = async () => {
    if (!idea) return;
    const voiceProfile = active.creatorVoiceProfile;
    const hasVoiceProfile = voiceProfile && Object.values(voiceProfile).some((value) => value.trim().length > 0);
    const res = await run({
      niche: nicheOf(active),
      idea: ideaForAi(idea),
      durationSec: Number(duration),
      format: active.videoFormat,
      style,
      notes,
      creatorVoiceProfile: hasVoiceProfile ? voiceProfile : undefined,
    });
    if (res) updateProject(active.id, { script: res });
  };

  const setScript = (patch: Partial<Script>) =>
    script && updateActive({ script: { ...script, ...patch } });
  const setSegment = (i: number, patch: Partial<ScriptSegment>) =>
    script &&
    setScript({ segments: script.segments.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  const fullText = script ? scriptToText(script) : "";
  const spoken = script
    ? [script.hook, ...script.segments.map((s) => s.text), script.cta].join(" ")
    : "";
  const words = wordCount(spoken);
  const hookReview = script ? scoreHook(script.hook) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <Panel title="Sumber: ide">
          {idea ? (
            <div className="space-y-2 text-sm">
              <p className="font-semibold">{idea.title}</p>
              <p className="italic text-muted-foreground">“{idea.hook}”</p>
            </div>
          ) : (
            <NeedsPrevious
              text="Belum ada ide terpilih untuk proyek ini."
              to="/ide"
              cta="Pilih ide dulu"
            />
          )}
        </Panel>
        <Panel title="Pengaturan">
          <div className="space-y-4">
            <Field label="Durasi target">
              <SimpleSelect
                value={duration}
                onChange={setDuration}
                options={DURATIONS}
                ariaLabel="Durasi target"
              />
            </Field>
            <Field label="Gaya penyampaian">
              <SimpleSelect
                value={style}
                onChange={setStyle}
                options={STYLES}
                ariaLabel="Gaya penyampaian"
              />
            </Field>
            <Field label="Catatan (opsional)">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="mis. sebut nama channel di akhir, hindari kata kasar"
              />
            </Field>
            <div className="rounded-lg border border-border p-3 space-y-3">
              <div>
                <p className="text-sm font-semibold">Creator Voice Profile</p>
                <p className="text-xs text-muted-foreground">Tersimpan per proyek dan dipakai saat AI menulis ulang naskah.</p>
              </div>
              <Field label="Karakter suara"><Input value={active.creatorVoiceProfile?.tone ?? ""} placeholder="mis. hangat, spontan, sedikit humor" onChange={(e) => updateActive({ creatorVoiceProfile: { tone: e.target.value, pacing: active.creatorVoiceProfile?.pacing ?? "", vocabulary: active.creatorVoiceProfile?.vocabulary ?? "", signaturePhrases: active.creatorVoiceProfile?.signaturePhrases ?? "", avoidWords: active.creatorVoiceProfile?.avoidWords ?? "", ctaStyle: active.creatorVoiceProfile?.ctaStyle ?? "" } })} /></Field>
              <Field label="Ritme bicara"><Input value={active.creatorVoiceProfile?.pacing ?? ""} placeholder="mis. cepat, jeda dramatis di bagian penting" onChange={(e) => updateActive({ creatorVoiceProfile: { tone: active.creatorVoiceProfile?.tone ?? "", pacing: e.target.value, vocabulary: active.creatorVoiceProfile?.vocabulary ?? "", signaturePhrases: active.creatorVoiceProfile?.signaturePhrases ?? "", avoidWords: active.creatorVoiceProfile?.avoidWords ?? "", ctaStyle: active.creatorVoiceProfile?.ctaStyle ?? "" } })} /></Field>
              <Field label="Pilihan kata"><Input value={active.creatorVoiceProfile?.vocabulary ?? ""} placeholder="mis. bahasa Indonesia sehari-hari, sederhana" onChange={(e) => updateActive({ creatorVoiceProfile: { tone: active.creatorVoiceProfile?.tone ?? "", pacing: active.creatorVoiceProfile?.pacing ?? "", vocabulary: e.target.value, signaturePhrases: active.creatorVoiceProfile?.signaturePhrases ?? "", avoidWords: active.creatorVoiceProfile?.avoidWords ?? "", ctaStyle: active.creatorVoiceProfile?.ctaStyle ?? "" } })} /></Field>
              <Field label="Frasa khas"><Input value={active.creatorVoiceProfile?.signaturePhrases ?? ""} placeholder="mis. teman-teman, coba lihat ini" onChange={(e) => updateActive({ creatorVoiceProfile: { tone: active.creatorVoiceProfile?.tone ?? "", pacing: active.creatorVoiceProfile?.pacing ?? "", vocabulary: active.creatorVoiceProfile?.vocabulary ?? "", signaturePhrases: e.target.value, avoidWords: active.creatorVoiceProfile?.avoidWords ?? "", ctaStyle: active.creatorVoiceProfile?.ctaStyle ?? "" } })} /></Field>
              <Field label="Kata/gaya yang dihindari"><Input value={active.creatorVoiceProfile?.avoidWords ?? ""} placeholder="mis. terlalu formal, clickbait palsu, kata kasar" onChange={(e) => updateActive({ creatorVoiceProfile: { tone: active.creatorVoiceProfile?.tone ?? "", pacing: active.creatorVoiceProfile?.pacing ?? "", vocabulary: active.creatorVoiceProfile?.vocabulary ?? "", signaturePhrases: active.creatorVoiceProfile?.signaturePhrases ?? "", avoidWords: e.target.value, ctaStyle: active.creatorVoiceProfile?.ctaStyle ?? "" } })} /></Field>
              <Field label="Gaya CTA"><Input value={active.creatorVoiceProfile?.ctaStyle ?? ""} placeholder="mis. ajak komentar dengan pertanyaan singkat" onChange={(e) => updateActive({ creatorVoiceProfile: { tone: active.creatorVoiceProfile?.tone ?? "", pacing: active.creatorVoiceProfile?.pacing ?? "", vocabulary: active.creatorVoiceProfile?.vocabulary ?? "", signaturePhrases: active.creatorVoiceProfile?.signaturePhrases ?? "", avoidWords: active.creatorVoiceProfile?.avoidWords ?? "", ctaStyle: e.target.value } })} /></Field>
            </div>
            <GenerateButton loading={loading} onClick={generate} disabled={!idea}>
              {script ? "Tulis ulang naskah" : "Tulis naskah"}
            </GenerateButton>
          </div>
        </Panel>
      </div>

      <div>
        {loading ? (
          <GeneratingSkeleton />
        ) : !script ? (
          <EmptyResult
            icon={ScrollText}
            text="Naskah dari AI akan tampil di sini dan bisa diedit per bagian."
          />
        ) : (
          <Panel
            title="Naskah"
            aside={
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-muted-foreground">
                  {words} kata · ±{Math.round(words / 2.5)} dtk
                </span>
                <CopyButton text={fullText} label="Salin naskah" />
              </div>
            }
          >
            <div className="space-y-4">
              <Field label="Judul">
                <Input
                  value={script.title}
                  onChange={(e) => setScript({ title: e.target.value })}
                />
              </Field>
              {hookReview && (
                <div className="rounded-lg border border-border bg-surface p-3" aria-live="polite">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">Evaluasi hook</p>
                    <span className="text-sm font-bold">{hookReview.total}/100 · {hookReview.label}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {Object.entries(hookReview.dimensions).map(([key, value]) => (
                      <div key={key} className="text-xs"><p className="capitalize text-muted-foreground">{key}</p><p className="font-semibold">{value}/5</p></div>
                    ))}
                  </div>
                  {hookReview.improvements.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Perlu diperkuat: {hookReview.improvements.join(", ")}.</p>}
                  <p className="mt-1 text-[11px] text-muted-foreground">Skor heuristik berbasis teks, bukan prediksi performa atau jaminan viral.</p>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">Alternatif hook</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setHookCandidates(generateHookCandidates(script.title, script.hook))}
                >
                  Buat 5 alternatif
                </Button>
              </div>
              {hookCandidates.length > 0 && (
                <div className="space-y-2 rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground">Pilih salah satu untuk mengganti hook. Alternatif dibuat dari judul dan hook yang sudah ada, tanpa memanggil AI/API.</p>
                  {hookCandidates.map((candidate) => (
                    <button
                      key={candidate.formula}
                      type="button"
                      onClick={() => setScript({ hook: candidate.hook })}
                      className="w-full rounded-md border border-border p-3 text-left transition-colors hover:bg-muted"
                    >
                      <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{candidate.formula}</span>
                        <span>{candidate.score.total}/100</span>
                      </span>
                      <span className="mt-1 block text-sm font-medium">{candidate.hook}</span>
                    </button>
                  ))}
                </div>
              )}
              <Field label="Hook (0–3 detik)">
                <Textarea
                  value={script.hook}
                  onChange={(e) => setScript({ hook: e.target.value })}
                  rows={2}
                  className="border-primary/40 text-base font-semibold"
                />
              </Field>
              {script.segments.map((seg, i) => (
                <div key={i} className="rounded-xl border border-border bg-surface p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Input
                      value={seg.label}
                      onChange={(e) => setSegment(i, { label: e.target.value })}
                      className="h-8 w-36 font-semibold"
                      aria-label="Label segmen"
                    />
                    <Input
                      value={seg.timing}
                      onChange={(e) => setSegment(i, { timing: e.target.value })}
                      className="h-8 w-32 font-mono text-xs"
                      aria-label="Timing segmen"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto"
                      aria-label="Hapus segmen"
                      onClick={() =>
                        setScript({ segments: script.segments.filter((_, j) => j !== i) })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <Textarea
                    value={seg.text}
                    onChange={(e) => setSegment(i, { text: e.target.value })}
                    rows={3}
                    aria-label="Teks segmen"
                    className="[field-sizing:content]"
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">Visual:</span> {seg.visualNote}
                  </p>
                </div>
              ))}
              <Button
                variant="glass"
                size="sm"
                onClick={() =>
                  setScript({
                    segments: [
                      ...script.segments,
                      { label: "Segmen baru", timing: "", text: "", visualNote: "" },
                    ],
                  })
                }
              >
                <Plus /> Tambah segmen
              </Button>
              <Field label="CTA">
                <Textarea
                  value={script.cta}
                  onChange={(e) => setScript({ cta: e.target.value })}
                  rows={2}
                />
              </Field>
            </div>
          </Panel>
        )}
        <NextStep to="/adegan" label="Pecah jadi adegan" ready={!!script} />
      </div>
    </div>
  );
}
