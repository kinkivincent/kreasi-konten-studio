/* eslint-disable prettier/prettier */
import { useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LineChart, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, PageHeader, Panel, ProjectWorkspace } from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import type { RetentionAnalysis, RetentionPoint } from "@/lib/studio-types";
import { parseRetentionCsv } from "@/lib/retention-csv";

export const Route = createFileRoute("/retention")({
  head: () => ({
    meta: [
      { title: "YT Retention — Studio Konten AI" },
      {
        name: "description",
        content: "Analisis kurva retensi penonton dan temukan titik penurunan video.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={LineChart}
        eyebrow="Analitik Performa Video"
        title="YT Retention"
        description="Masukkan metrik dan titik kurva retensi dari YouTube Analytics untuk menemukan bagian video yang perlu diperbaiki."
      />
      <ProjectWorkspace render={() => <RetentionWorkspace />} />
    </>
  ),
});

const EMPTY_POINTS: RetentionPoint[] = [];

function initialAnalysis(title: string): RetentionAnalysis {
  return {
    videoTitle: title,
    durationSec: 60,
    views: 0,
    averageViewDurationSec: 0,
    averagePercentageViewed: 0,
    points: [{ timeSec: 0, retentionPercent: 100, note: "Awal video" }],
  };
}

function formatTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

function RetentionWorkspace() {
  const { active, updateActive } = useStudio();
  const activeIdRef = useRef(active?.id);
  activeIdRef.current = active?.id;
  const analysis = active?.retentionAnalysis ?? null;
  const points = analysis?.points ?? EMPTY_POINTS;

  if (!active) return null;

  const save = (next: RetentionAnalysis) => updateActive({ retentionAnalysis: next });
  const update = (patch: Partial<RetentionAnalysis>) => {
    if (!analysis) return;
    save({ ...analysis, ...patch });
  };

  const addPoint = () => {
    if (!analysis) return;
    const nextTime = Math.min(
      analysis.durationSec,
      Math.max(0, ...points.map((point) => point.timeSec)) + 15,
    );
    if (points.some((point) => point.timeSec === nextTime)) {
      toast.error("Titik sudah ada pada waktu tersebut");
      return;
    }
    save({
      ...analysis,
      points: [...points, { timeSec: nextTime, retentionPercent: 50, note: "" }].sort(
        (a, b) => a.timeSec - b.timeSec,
      ),
    });
  };

  const updatePoint = (index: number, patch: Partial<RetentionPoint>) => {
    if (!analysis) return;
    save({
      ...analysis,
      points: points
        .map((point, i) => (i === index ? { ...point, ...patch } : point))
        .sort((a, b) => a.timeSec - b.timeSec),
    });
  };

  const removePoint = (index: number) => {
    if (!analysis) return;
    save({ ...analysis, points: points.filter((_, i) => i !== index) });
  };

  const sortedPoints = [...points].sort((a, b) => a.timeSec - b.timeSec);
  const largestDrop = sortedPoints.slice(1).reduce<{
    drop: number;
    from: RetentionPoint | null;
    to: RetentionPoint | null;
  }>(
    (worst, point, index) => {
      const previous = sortedPoints[index];
      if (!previous) return worst;
      const drop = previous.retentionPercent - point.retentionPercent;
      return drop > worst.drop ? { drop, from: previous, to: point } : worst;
    },
    { drop: 0, from: null as RetentionPoint | null, to: null as RetentionPoint | null },
  );
  const earlyPoint = sortedPoints.find((point) => point.timeSec >= 30);
  const earlyDrop = earlyPoint ? 100 - earlyPoint.retentionPercent : null;

  const recommendations: string[] = [];
  if (analysis && earlyDrop !== null && earlyDrop >= 30) {
    recommendations.push(
      "Penurunan 30 detik pertama cukup besar. Perkuat hook, tampilkan hasil/konflik lebih cepat, dan pangkas intro.",
    );
  } else if (analysis && earlyDrop !== null && earlyDrop >= 15) {
    recommendations.push(
      "Periksa 30 detik pembuka. Pastikan visual dan narasi langsung sesuai janji judul serta thumbnail.",
    );
  }
  if (largestDrop.drop >= 10 && largestDrop.from && largestDrop.to) {
    recommendations.push(
      `Penurunan terbesar ${largestDrop.drop.toFixed(1)} poin terjadi dari ${formatTime(largestDrop.from.timeSec)} ke ${formatTime(largestDrop.to.timeSec)}. Tinjau bagian tersebut: kemungkinan tempo lambat, pengulangan, atau perubahan topik.`,
    );
  }
  if (analysis && analysis.averagePercentageViewed > 0 && analysis.averagePercentageViewed < 35) {
    recommendations.push(
      "Rata-rata persentase ditonton di bawah 35%. Evaluasi struktur, pacing, dan apakah payoff datang terlalu lambat.",
    );
  }
  if (analysis && analysis.averagePercentageViewed >= 70) {
    recommendations.push(
      "Persentase rata-rata ditonton kuat. Pertahankan pola pembuka dan pacing, lalu uji variasi hook tanpa mengubah format inti.",
    );
  }
  if (!recommendations.length) {
    recommendations.push(
      "Belum terlihat sinyal penurunan besar dari data yang dimasukkan. Tambahkan titik kurva yang lebih rapat untuk diagnosis lebih akurat.",
    );
  }

  return (
    <div className="space-y-6">
      {!analysis ? (
        <Panel title="Mulai analisis retensi">
          <p className="mb-4 text-sm text-muted-foreground">
            Buat lembar analisis untuk proyek ini. Anda dapat mengisi metrik dan titik kurva
            berdasarkan laporan YouTube Analytics.
          </p>          <div className="mb-4 space-y-2">
            <p className="text-sm font-medium">Atau impor CSV retensi absolut langsung</p>
            <Input
              type="file"
              accept=".csv,text/csv"
              aria-label="Impor CSV retensi YouTube"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const projectId = active.id;
                try {
                  const fileText = await file.text();
                  if (activeIdRef.current !== projectId) {
                    toast.error("Proyek aktif berubah. Impor CSV dibatalkan agar data tidak tertukar.");
                    return;
                  }
                  const imported = parseRetentionCsv(fileText);
                  save({
                    ...initialAnalysis(active.youtubePackage?.title || active.name),
                    durationSec: imported.durationSec,
                    points: imported.points,
                  });
                  toast.success("Berhasil mengimpor " + imported.importedRows + " titik retensi");
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "CSV tidak dapat dibaca");
                } finally {
                  event.target.value = "";
                }
              }}
            />
            <p className="text-xs text-muted-foreground">Wajib memiliki kolom "Absolute audience retention". Impor akan membuat lembar analisis baru.</p>
          </div>
          <Button
            variant="hero"
            onClick={() => {
              save(initialAnalysis(active.youtubePackage?.title || active.name));
              toast.success("Lembar analisis retensi dibuat");
            }}
          >
            <Plus /> Buat analisis
          </Button>
        </Panel>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="outline">Data manual · belum terhubung ke YouTube Analytics</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                save(initialAnalysis(active.youtubePackage?.title || active.name));
                toast.success("Lembar analisis direset");
              }}
            >
              Reset lembar
            </Button>
          </div>

          <Panel title="Impor kurva dari YouTube Studio">
            <p className="mb-3 text-sm text-muted-foreground">
              Unggah CSV ekspor retensi absolut. Sistem membaca kolom waktu dan Absolute audience retention,
              lalu mengganti titik kurva manual pada proyek ini.
            </p>
            <Input
              type="file"
              accept=".csv,text/csv"
              aria-label="Impor CSV retensi YouTube"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const projectId = active.id;
                try {
                  const fileText = await file.text();
                  if (activeIdRef.current !== projectId) {
                    toast.error("Proyek aktif berubah. Impor CSV dibatalkan agar data tidak tertukar.");
                    return;
                  }
                  const imported = parseRetentionCsv(fileText);
                  const base = analysis ?? initialAnalysis(active.youtubePackage?.title || active.name);
                  save({ ...base, durationSec: imported.durationSec, points: imported.points });
                  toast.success("Berhasil mengimpor " + imported.importedRows + " titik retensi");
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "CSV tidak dapat dibaca");
                } finally {
                  event.target.value = "";
                }
              }}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Relative audience retention tidak diimpor karena skalanya berbeda dari retensi absolut.
            </p>
          </Panel>

          <Panel title="Metrik video">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Judul video">
                <Input
                  value={analysis.videoTitle}
                  onChange={(event) => update({ videoTitle: event.target.value })}
                />
              </Field>
              <Field label="Durasi video (detik)">
                <Input
                  type="number"
                  min="1"
                  value={analysis.durationSec}
                  onChange={(event) =>
                    update({ durationSec: Math.max(1, Number(event.target.value) || 1) })
                  }
                />
              </Field>
              <Field label="Views">
                <Input
                  type="number"
                  min="0"
                  value={analysis.views}
                  onChange={(event) =>
                    update({ views: Math.max(0, Number(event.target.value) || 0) })
                  }
                />
              </Field>
              <Field label="Rata-rata durasi ditonton (detik)">
                <Input
                  type="number"
                  min="0"
                  value={analysis.averageViewDurationSec}
                  onChange={(event) =>
                    update({
                      averageViewDurationSec: Math.max(0, Number(event.target.value) || 0),
                    })
                  }
                />
              </Field>
              <Field label="Rata-rata persentase ditonton (%)">
                <Input
                  type="number"
                  min="0"
                  max="1000"
                  step="0.1"
                  value={analysis.averagePercentageViewed}
                  onChange={(event) =>
                    update({
                      averagePercentageViewed: Math.max(0, Number(event.target.value) || 0),
                    })
                  }
                />
              </Field>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Salin angka dari YouTube Studio → Analytics → Engagement. Untuk Shorts, gunakan metrik
              retensi yang tersedia pada laporan video.
            </p>
          </Panel>

          <Panel
            title="Kurva retensi penonton"
            aside={<Badge variant="outline">{points.length} titik data</Badge>}
          >
            <p className="mb-4 text-sm text-muted-foreground">
              Masukkan waktu dan persentase penonton yang masih bertahan pada titik tersebut. Data
              diurutkan otomatis berdasarkan waktu.
            </p>
            <div className="space-y-3">
              {points.map((point, index) => (
                <div
                  key={index}
                  className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[100px_120px_1fr_auto] sm:items-end"
                >
                  <Field label="Waktu (detik)">
                    <Input
                      type="number"
                      min="0"
                      max={analysis.durationSec}
                      value={point.timeSec}
                      onChange={(event) =>
                        updatePoint(index, {
                          timeSec: Math.min(
                            analysis.durationSec,
                            Math.max(0, Number(event.target.value) || 0),
                          ),
                        })
                      }
                    />
                  </Field>
                  <Field label="Retensi (%)">
                    <Input
                      type="number"
                      min="0"                      max="100"
                      step="0.1"
                      value={point.retentionPercent}
                      onChange={(event) =>
                        updatePoint(index, {
                          retentionPercent: Math.min(
                            100,
                            Math.max(0, Number(event.target.value) || 0),
                          ),
                        })
                      }
                    />
                  </Field>
                  <Field label="Catatan segmen">
                    <Input
                      value={point.note}
                      onChange={(event) => updatePoint(index, { note: event.target.value })}
                      placeholder="mis. intro selesai, mulai mukbang"
                    />
                  </Field>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus titik ${index + 1}`}
                    onClick={() => removePoint(index)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button
              className="mt-4"
              variant="outline"
              onClick={addPoint}
              disabled={
                points.length >= 50 ||
                (points.length > 0 &&
                  Math.max(...points.map((point) => point.timeSec)) >= analysis.durationSec)
              }
            >
              <Plus /> Tambah titik retensi
            </Button>
          </Panel>

          <Panel title="Diagnosis otomatis dari data yang dimasukkan">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-surface p-3">
                <p className="text-xs text-muted-foreground">Views</p>
                <p className="mt-1 text-2xl font-semibold">
                  {analysis.views.toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-lg bg-surface p-3">
                <p className="text-xs text-muted-foreground">Average view duration</p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatTime(analysis.averageViewDurationSec)}
                </p>
              </div>
              <div className="rounded-lg bg-surface p-3">
                <p className="text-xs text-muted-foreground">Average percentage viewed</p>
                <p className="mt-1 text-2xl font-semibold">
                  {analysis.averagePercentageViewed.toFixed(1)}%
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {sortedPoints.map((point, index) => (
                <div key={index}>
                  <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                    <span>
                      {formatTime(point.timeSec)}
                      {point.note ? ` · ${point.note}` : ""}
                    </span>
                    <strong>{point.retentionPercent.toFixed(1)}%</strong>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${point.retentionPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-lg border border-border p-4">
              <h3 className="mb-2 text-sm font-semibold">Rekomendasi perbaikan</h3>
              <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                {recommendations.map((recommendation, index) => (
                  <li key={index}>{recommendation}</li>
                ))}
              </ul>
            </div>
          </Panel>
        </>
      )}
      <Panel title="Status integrasi">
        <p className="text-sm text-muted-foreground">
          Data pada modul ini dimasukkan manual dan disimpan pada proyek di browser ini. Pengambilan
          metrik otomatis, sinkronisasi channel, dan perbandingan langsung antarvideo memerlukan
          koneksi YouTube OAuth serta YouTube Analytics API; belum diaktifkan.
        </p>
      </Panel>
    </div>
  );
}