import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Mic, Pause, Play } from "lucide-react";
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
import { generateVoiceOver } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { nicheOf, scriptToText, voiceOverInput, type VoiceOverLine } from "@/lib/studio-types";

export const Route = createFileRoute("/voice-over")({
  head: () => ({
    meta: [
      { title: "Skrip Voice-over Bahasa Indonesia — Studio Konten AI" },
      {
        name: "description",
        content:
          "Ubah naskah jadi skrip voice-over Bahasa Indonesia dengan arahan intonasi dan jeda per baris.",
      },
      { property: "og:title", content: "Skrip Voice-over Bahasa Indonesia — Studio Konten AI" },
      {
        property: "og:description",
        content: "Skrip VO siap rekam lengkap dengan arahan intonasi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Mic}
        eyebrow="Langkah 06 · Voice-over"
        title="Voice-over Indonesia"
        description="Skrip VO yang enak diucapkan, dengan arahan intonasi dan jeda. Bisa dicek dengan suara pratinjau bawaan browser."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <VoiceWorkspace />} />
    </>
  ),
});

const VOICES = [
  "Narator pria hangat",
  "Narator wanita ceria",
  "Suara berat dokumenter",
  "Anak muda santai (gaul)",
  "Pendongeng misterius",
] as const;
const TONES = [
  "Antusias natural",
  "Tenang & meyakinkan",
  "Dramatis",
  "Lucu",
  "Berbisik misterius",
] as const;

function VoiceWorkspace() {
  const { active, updateActive, updateProject } = useStudio();
  const [scriptText, setScriptText] = useState(active?.script ? scriptToText(active.script) : "");
  const [voice, setVoice] = useState<(typeof VOICES)[number]>("Narator pria hangat");
  const [tone, setTone] = useState<(typeof TONES)[number]>("Antusias natural");
  const [speaking, setSpeaking] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const { run, loading } = useAiAction(generateVoiceOver, voiceOverInput);

  useEffect(() => {
    setCanSpeak("speechSynthesis" in window);
    return () => window.speechSynthesis?.cancel();
  }, []);

  if (!active) return null;
  const vo = active.voiceOver;
  const title = active.script?.title ?? active.selectedIdea?.title ?? active.name;

  const generate = async () => {
    const res = await run({
      niche: nicheOf(active),
      title,
      scriptText,
      voiceCharacter: voice,
      tone,
      scenes: active.scenes.map((s) => ({ number: s.number, narration: s.narration })),
    });
    if (res) updateProject(active.id, { voiceOver: res });
  };

  const setLine = (i: number, patch: Partial<VoiceOverLine>) =>
    vo &&
    updateActive({
      voiceOver: { ...vo, lines: vo.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) },
    });

  const plain = vo?.lines.map((l) => l.text).join("\n") ?? "";
  const annotated = vo
    ? [
        `Arahan: ${vo.voiceDirection}`,
        ...vo.lines.map(
          (l) =>
            `[${l.direction}] ${l.text}${l.pauseAfterSec ? ` (jeda ${l.pauseAfterSec} dtk)` : ""}`,
        ),
      ].join("\n")
    : "";

  const togglePreview = () => {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(plain);
    u.lang = "id-ID";
    const idVoice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("id"));
    if (idVoice) u.voice = idVoice;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-6">
        <Panel title="Sumber: naskah">
          {!active.script && (
            <div className="mb-3">
              <NeedsPrevious
                text="Belum ada naskah. Tulis dengan AI atau tempel di bawah."
                to="/naskah"
                cta="Ke Naskah"
              />
            </div>
          )}
          <Textarea
            value={scriptText}
            onChange={(e) => setScriptText(e.target.value)}
            rows={8}
            aria-label="Naskah sumber"
            className="font-mono text-xs"
          />
        </Panel>
        <Panel title="Karakter suara">
          <div className="space-y-4">
            <Field label="Karakter">
              <SimpleSelect
                value={voice}
                onChange={setVoice}
                options={VOICES}
                ariaLabel="Karakter suara"
              />
            </Field>
            <Field label="Tone">
              <SimpleSelect value={tone} onChange={setTone} options={TONES} ariaLabel="Tone" />
            </Field>
            <GenerateButton loading={loading} onClick={generate}>
              {vo ? "Buat ulang skrip VO" : "Buat skrip VO"}
            </GenerateButton>
          </div>
        </Panel>
      </div>
      <div>
        {loading ? (
          <GeneratingSkeleton />
        ) : !vo ? (
          <EmptyResult
            icon={Mic}
            text="Skrip voice-over dengan arahan intonasi akan muncul di sini."
          />
        ) : (
          <Panel
            title="Skrip voice-over"
            aside={
              <span className="font-mono text-xs text-muted-foreground">
                ±{vo.estimatedDurationSec} dtk
              </span>
            }
          >
            <p className="mb-4 rounded-lg border border-signal/30 bg-signal/5 p-3 text-sm">
              <span className="font-semibold text-signal">Arahan umum:</span> {vo.voiceDirection}
            </p>
            <div className="mb-4 flex flex-wrap gap-2">
              <CopyButton text={plain} label="Salin teks bersih" />
              <CopyButton text={annotated} label="Salin dengan arahan" />
              {canSpeak && (
                <Button variant="glass" size="sm" onClick={togglePreview}>
                  {speaking ? <Pause /> : <Play />} {speaking ? "Hentikan" : "Dengar pratinjau"}
                </Button>
              )}
            </div>
            {canSpeak && (
              <p className="-mt-2 mb-4 text-[11px] text-muted-foreground">
                Pratinjau memakai suara bawaan browser (bukan suara AI), hanya untuk cek tempo.
              </p>
            )}
            <ol className="space-y-3">
              {vo.lines.map((l, i) => (
                <li
                  key={i}
                  className="grid gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-[64px_1fr]"
                >
                  <span className="font-mono text-xs text-muted-foreground">
                    {l.sceneNumber ? `ADG ${l.sceneNumber}` : "—"}
                  </span>
                  <div className="space-y-2">
                    <Textarea
                      value={l.text}
                      onChange={(e) => setLine(i, { text: e.target.value })}
                      rows={2}
                      className="text-base [field-sizing:content]"
                      aria-label={`Baris ${i + 1}`}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        value={l.direction}
                        onChange={(e) => setLine(i, { direction: e.target.value })}
                        className="h-8 flex-1 text-xs italic text-primary"
                        aria-label="Arahan intonasi"
                      />
                      <span className="font-mono text-[11px] text-muted-foreground">
                        jeda {l.pauseAfterSec} dtk
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        )}
        <NextStep to="/seo" label="Buat SEO YouTube" ready={!!vo} />
      </div>
    </div>
  );
}
