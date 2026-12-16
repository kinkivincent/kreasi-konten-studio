import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CopyButton,
  Field,
  PageHeader,
  Panel,
  ProjectWorkspace,
} from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import { formatChapterTimestamp, validateChapterList } from "@/lib/chapters";
import type { YoutubeChapter, YoutubeChapters } from "@/lib/studio-types";

export const Route = createFileRoute("/chapters")({
  head: () => ({
    meta: [
      { title: "YT Chapters — Studio Konten AI" },
      {
        name: "description",
        content: "Susun timestamp chapter video YouTube dan validasi formatnya.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={BookOpen}
        eyebrow="Struktur Video"
        title="YT Chapters"
        description="Buat timestamp dan judul bagian video panjang, lalu periksa aturan chapter YouTube sebelum ditempel ke deskripsi."
      />
      <ProjectWorkspace render={() => <ChaptersWorkspace />} />
    </>
  ),
});

function ChaptersWorkspace() {
  const { active, updateActive } = useStudio();
  const data = active?.youtubeChapters ?? null;

  if (!active) return null;

  const save = (next: YoutubeChapters) => updateActive({ youtubeChapters: next });
  const sorted = [...(data?.chapters ?? [])].sort((a, b) => a.startSec - b.startSec);
  const errors = data ? validateChapterList(data.chapters, data.durationSec) : [];
  const output = sorted
    .map((chapter) => `${formatChapterTimestamp(chapter.startSec)} ${chapter.title}`)
    .join("\n");

  const updateChapter = (id: string, patch: Partial<YoutubeChapter>) => {
    if (!data) return;
    save({
      ...data,
      chapters: data.chapters.map((chapter) =>
        chapter.id === id ? { ...chapter, ...patch } : chapter,
      ),
    });
  };

  const addChapter = () => {
    if (!data) return;
    const last = sorted[sorted.length - 1];
    const nextStart = last ? last.startSec + 30 : 0;
    if (nextStart >= data.durationSec) {
      toast.error("Tidak ada ruang waktu lagi untuk chapter baru");
      return;
    }
    save({
      ...data,
      chapters: [...data.chapters, { id: crypto.randomUUID(), startSec: nextStart, title: "" }],
    });
  };

  const removeChapter = (id: string) => {
    if (!data) return;
    save({ ...data, chapters: data.chapters.filter((chapter) => chapter.id !== id) });
  };

  return (
    <div className="space-y-6">
      {!data ? (
        <Panel title="Mulai susun chapters">
          <p className="mb-4 text-sm text-muted-foreground">
            Modul ini ditujukan untuk video panjang. Chapter pertama dimulai dari 00:00, minimal
            tiga chapter, dan jarak antarchapter minimal 10 detik.
          </p>
          <Button
            variant="hero"
            onClick={() => {
              save({
                videoTitle: active.youtubePackage?.title || active.name,
                durationSec: 300,
                chapters: [
                  { id: crypto.randomUUID(), startSec: 0, title: "" },
                  { id: crypto.randomUUID(), startSec: 60, title: "" },
                  { id: crypto.randomUUID(), startSec: 120, title: "" },
                ],
              });
              toast.success("Template chapter dibuat");
            }}
          >
            <Plus /> Buat template chapters
          </Button>
        </Panel>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">Untuk video panjang</Badge>
            <Badge variant="secondary">{data.chapters.length} chapter</Badge>
            {errors.length === 0 ? (
              <Badge variant="secondary">Format valid</Badge>
            ) : (
              <Badge variant="destructive">{errors.length} pemeriksaan gagal</Badge>
            )}
          </div>

          <Panel title="Informasi video">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Judul video">
                <Input
                  value={data.videoTitle}
                  onChange={(event) => save({ ...data, videoTitle: event.target.value })}
                />
              </Field>
              <Field label="Durasi video (detik)">
                <Input
                  type="number"
                  min="30"
                  value={data.durationSec}
                  onChange={(event) =>
                    save({
                      ...data,
                      durationSec: Math.max(30, Number(event.target.value) || 30),
                    })
                  }
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Daftar timestamp">
            <div className="space-y-3">
              {sorted.map((chapter, index) => (
                <div
                  key={chapter.id}
                  className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[130px_1fr_auto] sm:items-end"
                >
                  <Field label="Mulai (detik)">
                    <Input
                      type="number"
                      min="0"
                      max={Math.max(0, data.durationSec - 1)}
                      value={chapter.startSec}
                      onChange={(event) =>
                        updateChapter(chapter.id, {
                          startSec: Math.min(
                            data.durationSec - 1,
                            Math.max(0, Number(event.target.value) || 0),
                          ),
                        })
                      }
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatChapterTimestamp(chapter.startSec)}
                    </p>
                  </Field>
                  <Field label={`Judul chapter ${index + 1}`}>
                    <Input
                      value={chapter.title}
                      onChange={(event) => updateChapter(chapter.id, { title: event.target.value })}
                      placeholder="mis. Persiapan bahan"
                    />
                  </Field>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus chapter"
                    onClick={() => removeChapter(chapter.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button className="mt-4" variant="outline" onClick={addChapter}>
              <Plus /> Tambah chapter
            </Button>
          </Panel>

          <Panel title="Validasi format YouTube">
            {errors.length ? (
              <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Struktur memenuhi pemeriksaan dasar: chapter pertama 00:00, minimal tiga bagian,
                judul terisi, dan jarak minimal 10 detik.
              </p>
            )}
          </Panel>

          <Panel title="Teks chapters untuk deskripsi">
            <p className="mb-3 text-sm text-muted-foreground">
              Salin dan tempel hasil ini ke deskripsi video panjang. Pastikan timestamp sesuai
              dengan hasil akhir video.
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-surface p-3 text-sm">
              {output}
            </pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton text={output} label="Salin chapters" />
              <Button
                variant="outline"
                onClick={() => {
                  save({
                    videoTitle: data.videoTitle,
                    durationSec: 300,
                    chapters: [
                      { id: crypto.randomUUID(), startSec: 0, title: "" },
                      { id: crypto.randomUUID(), startSec: 60, title: "" },
                      { id: crypto.randomUUID(), startSec: 120, title: "" },
                    ],
                  });
                }}
              >
                Reset template
              </Button>
            </div>
          </Panel>
        </>
      )}
      <Panel title="Catatan penggunaan">
        <p className="text-sm text-muted-foreground">
          Chapters umumnya digunakan pada video panjang, bukan Shorts. Timestamp dan judul tetap
          harus dicocokkan dengan timeline final; modul ini tidak membaca durasi media atau menulis
          deskripsi langsung ke YouTube.
        </p>
      </Panel>
    </div>
  );
}
