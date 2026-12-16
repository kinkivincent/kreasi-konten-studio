/* eslint-disable prettier/prettier */
import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Scissors, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CopyButton,
  Field,
  PageHeader,
  Panel,
  ProjectWorkspace,
  SimpleSelect,
} from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import type { EditClip, EditPlan } from "@/lib/studio-types";
import { parseTranscriptCaptions, transcriptEdlTsv, type TranscriptEditResult } from "@/lib/transcript-edl";

export const Route = createFileRoute("/edit")({
  head: () => ({
    meta: [
      { title: "YT Edit — Studio Konten AI" },
      {
        name: "description",
        content: "Susun timeline, trim, transisi, subtitle, dan catatan audio video.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Scissors}
        eyebrow="Ruang Penyuntingan"
        title="YT Edit"
        description="Susun urutan adegan, trim, transisi, subtitle, dan arahan audio. Perubahan tersimpan pada proyek aktif."
      />
      <ProjectWorkspace render={() => <EditWorkspace />} />
    </>
  ),
});

const TRANSITIONS = ["Cut", "Dissolve", "Fade", "Wipe", "Match cut"] as const;
const FORMATS = ["9:16", "16:9", "1:1"] as const;
const FRAME_RATES = ["24", "25", "30", "60"] as const;
const EMPTY_CLIPS: EditClip[] = [];

function makeClip(scene: { number: number; durationSec: number; narration: string }): EditClip {
  return {
    sceneNumber: scene.number,
    trimStartSec: 0,
    trimEndSec: Math.max(1, scene.durationSec || 5),
    transition: "Cut",
    subtitle: scene.narration,
    audioNote: "",
  };
}

function EditWorkspace() {
  const { active, updateActive } = useStudio();
  const [transcriptResult, setTranscriptResult] = useState<TranscriptEditResult | null>(null);
  const activeIdRef = useRef(active?.id);
  activeIdRef.current = active?.id;

  useEffect(() => {
    setTranscriptResult(null);
  }, [active?.id]);

  const scenes = active?.scenes ?? [];
  const plan = active?.editPlan ?? null;
  const clips = plan?.clips ?? EMPTY_CLIPS;
  const totalDuration = clips.reduce(
    (sum, clip) => sum + Math.max(0, clip.trimEndSec - clip.trimStartSec),
    0,
  );
  const edl = useMemo(
    () =>
      [
        "SCENE\tIN\tOUT\tTRANSITION\tSUBTITLE\tAUDIO",
        ...clips.map((clip) =>
          [
            clip.sceneNumber,
            clip.trimStartSec.toFixed(2),
            clip.trimEndSec.toFixed(2),
            clip.transition,
            clip.subtitle.replace(/\s+/g, " "),
            clip.audioNote.replace(/\s+/g, " "),
          ].join("\t"),
        ),
      ].join("\n"),
    [clips],
  );

  if (!active) return null;

  const savePlan = (next: EditPlan) => updateActive({ editPlan: next });

  const updateClip = (sceneNumber: number, patch: Partial<EditClip>) => {
    if (!plan) return;
    savePlan({
      ...plan,
      clips: plan.clips.map((clip) =>
        clip.sceneNumber === sceneNumber ? { ...clip, ...patch } : clip,
      ),
    });
  };

  const removeClip = (sceneNumber: number) => {
    if (!plan) return;
    savePlan({
      ...plan,
      clips: plan.clips.filter((clip) => clip.sceneNumber !== sceneNumber),
    });
  };

  const addClip = (sceneNumber: number) => {
    if (!plan) return;
    const scene = scenes.find((item) => item.number === sceneNumber);
    if (!scene || plan.clips.some((clip) => clip.sceneNumber === sceneNumber)) return;
    savePlan({
      ...plan,
      clips: [...plan.clips, makeClip(scene)].sort((a, b) => a.sceneNumber - b.sceneNumber),
    });
  };

  const initialize = () => {
    if (!scenes.length) {
      toast.error("Buat breakdown adegan terlebih dahulu");
      return;
    }
    savePlan({
      clips: scenes.map(makeClip),
      musicNote: "",
      exportFormat: active.videoFormat.includes("16:9") ? "16:9" : "9:16",
      frameRate: "30",
    });
    toast.success("Timeline dibuat dari seluruh adegan");
  };

  const downloadEdl = () => {
    const blob = new Blob([edl], {
      type: "text/tab-separated-values;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "yt-edit-decision-list.tsv";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("EDL berhasil diunduh");
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-xs text-muted-foreground">Klip dalam timeline</p>
          <p className="mt-1 font-display text-3xl">{clips.length}</p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted-foreground">Durasi hasil trim</p>
          <p className="mt-1 font-display text-3xl">
            {totalDuration.toFixed(1)} <span className="text-base">detik</span>
          </p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted-foreground">Adegan tersedia</p>
          <p className="mt-1 font-display text-3xl">{scenes.length}</p>
        </Panel>
      </div>

      <Panel title="Analisis transkrip → edit decision list">
        <p className="mb-3 text-sm text-muted-foreground">
          Unggah subtitle SRT atau WebVTT. Sistem menandai jeda antarsubtitle, kata pengisi, dan pengulangan sebagai kandidat edit—bukan memotong video otomatis.
        </p>
        <Input
          type="file"
          accept=".srt,.vtt,text/vtt,application/x-subrip"
          aria-label="Unggah transkrip SRT atau WebVTT"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const projectId = active.id;
            try {
              const fileText = await file.text();
              if (activeIdRef.current !== projectId) {
                toast.error("Proyek aktif berubah. Impor transkrip dibatalkan agar data tidak tertukar.");
                return;
              }
              const parsed = parseTranscriptCaptions(fileText);
              setTranscriptResult(parsed);
              toast.success("Transkrip dibaca: " + parsed.cues.length + " cue, " + parsed.suggestions.length + " kandidat edit");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Transkrip tidak dapat dibaca");
            } finally {
              event.target.value = "";
            }
          }}
        />
        {transcriptResult && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{transcriptResult.cues.length} cue · durasi terdeteksi {transcriptResult.durationSec} detik · {transcriptResult.suggestions.length} kandidat edit</span>
              <CopyButton text={transcriptEdlTsv(transcriptResult.suggestions)} label="Salin EDL transkrip (TSV)" />
            </div>
            {transcriptResult.suggestions.length ? (
              <div className="space-y-2">
                {transcriptResult.suggestions.map((item, index) => (
                  <div key={index} className="rounded-lg border border-border p-3 text-sm">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{item.type}</Badge>
                      <span className="font-mono text-xs">{item.startSec.toFixed(2)}s–{item.endSec.toFixed(2)}s</span>
                      <Badge variant="secondary">{item.confidence}</Badge>
                    </div>
                    <p className="font-medium">{item.excerpt}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.recommendation}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Tidak ada jeda panjang, kata pengisi, atau pengulangan yang terdeteksi pada transkrip ini.</p>
            )}
          </div>
        )}
      </Panel>

      {!plan ? (
        <Panel title="Mulai timeline">
          <p className="mb-4 text-sm text-muted-foreground">
            Timeline dibuat dari breakdown adegan proyek aktif. Setiap klip dapat diatur titik
            masuk/keluar, transisi, subtitle, dan catatan audionya.
          </p>
          <Button variant="hero" onClick={initialize} disabled={!scenes.length}>
            <Plus /> Buat timeline dari adegan
          </Button>
          {!scenes.length && (
            <p className="mt-3 text-xs text-muted-foreground">
              Belum ada adegan. Selesaikan Breakdown Adegan terlebih dahulu.
            </p>
          )}
        </Panel>
      ) : (
        <>
          <Panel title="Pengaturan sequence">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Rasio ekspor">
                <SimpleSelect
                  value={plan.exportFormat}
                  onChange={(value) => savePlan({ ...plan, exportFormat: value })}
                  options={FORMATS}
                  ariaLabel="Rasio ekspor"
                />
              </Field>
              <Field label="Frame rate">
                <SimpleSelect
                  value={plan.frameRate}
                  onChange={(value) => savePlan({ ...plan, frameRate: value })}
                  options={FRAME_RATES}
                  ariaLabel="Frame rate"
                />
              </Field>
              <Field label="Musik / sound bed">
                <Input
                  value={plan.musicNote}
                  onChange={(event) => savePlan({ ...plan, musicNote: event.target.value })}
                  placeholder="mis. musik ceria, volume -18 LUFS"
                />
              </Field>
            </div>
          </Panel>

          <Panel
            title="Timeline & klip"
            aside={<Badge variant="outline">{clips.length} klip</Badge>}
          >
            {clips.length ? (
              <div className="space-y-4">
                {clips.map((clip, index) => {
                  const scene = scenes.find((item) => item.number === clip.sceneNumber);
                  return (
                    <article
                      key={clip.sceneNumber}
                      className="rounded-xl border border-border bg-surface p-4"
                    >
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">
                          #{index + 1} · Adegan {clip.sceneNumber}
                        </Badge>
                        <span className="min-w-0 flex-1 text-sm font-semibold">
                          {scene?.shotType ?? "Adegan tersimpan"}
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Hapus adegan ${clip.sceneNumber} dari timeline`}
                          onClick={() => removeClip(clip.sceneNumber)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                      {scene && (
                        <p className="mb-3 text-xs text-muted-foreground">{scene.visual}</p>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <Field label="Trim masuk (detik)">
                          <Input
                            type="number"
                            min="0"
                            step="0.1"
                            value={clip.trimStartSec}
                            onChange={(event) =>
                              updateClip(clip.sceneNumber, {
                                trimStartSec: Math.max(0, Number(event.target.value) || 0),
                              })
                            }
                          />
                        </Field>
                        <Field label="Trim keluar (detik)">
                          <Input
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={clip.trimEndSec}
                            onChange={(event) =>
                              updateClip(clip.sceneNumber, {
                                trimEndSec: Math.max(0.1, Number(event.target.value) || 0.1),
                              })
                            }
                          />
                        </Field>
                        <Field label="Transisi keluar">
                          <SimpleSelect
                            value={clip.transition}
                            onChange={(value) =>
                              updateClip(clip.sceneNumber, { transition: value })
                            }
                            options={TRANSITIONS}
                            ariaLabel={`Transisi adegan ${clip.sceneNumber}`}
                          />
                        </Field>
                      </div>
                      {clip.trimEndSec <= clip.trimStartSec && (
                        <p className="mt-2 text-xs text-destructive">
                          Waktu keluar harus lebih besar dari waktu masuk.
                        </p>
                      )}
                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        <Field label="Subtitle / teks layar">
                          <Textarea
                            rows={2}
                            value={clip.subtitle}
                            onChange={(event) =>
                              updateClip(clip.sceneNumber, {
                                subtitle: event.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="Catatan audio / efek suara">
                          <Textarea
                            rows={2}
                            value={clip.audioNote}
                            onChange={(event) =>
                              updateClip(clip.sceneNumber, {
                                audioNote: event.target.value,
                              })
                            }
                            placeholder="mis. suara langkah, whoosh saat transisi"
                          />
                        </Field>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Semua klip dihapus dari timeline. Tambahkan kembali dari daftar adegan.
              </p>
            )}
          </Panel>

          <Panel title="Tambahkan adegan">
            <div className="flex flex-wrap gap-2">
              {scenes
                .filter((scene) => !clips.some((clip) => clip.sceneNumber === scene.number))
                .map((scene) => (
                  <Button
                    key={scene.number}
                    size="sm"
                    variant="outline"
                    onClick={() => addClip(scene.number)}
                  >
                    <Plus /> Adegan {scene.number}
                  </Button>
                ))}
              {scenes.every((scene) => clips.some((clip) => clip.sceneNumber === scene.number)) && (
                <p className="text-sm text-muted-foreground">Semua adegan sudah masuk timeline.</p>
              )}
            </div>
          </Panel>

          <Panel title="Export edit decision list">
            <p className="mb-3 text-sm text-muted-foreground">
              Salin daftar keputusan editing untuk diterapkan di editor video. Ini bukan file MP4
              hasil render.
            </p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={edl} label="Salin EDL (TSV)" />
              <Button variant="outline" onClick={downloadEdl}>
                Unduh EDL
              </Button>
            </div>
          </Panel>
        </>
      )}

      <Panel title="Batasan integrasi">
        <p className="text-sm text-muted-foreground">
          Workspace ini menyimpan keputusan editing dan menghasilkan EDL yang dapat dipakai sebagai
          panduan di editor eksternal. Pemotongan media asli, preview playback, mixing audio, dan
          rendering MP4 otomatis belum terhubung.
        </p>
      </Panel>
    </div>
  );
}
