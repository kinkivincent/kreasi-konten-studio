import { createFileRoute } from "@tanstack/react-router";
import { ClipboardCheck, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, PageHeader, Panel, ProjectWorkspace } from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import type { AuditItem, YoutubeAudit } from "@/lib/studio-types";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "YT Audit — Studio Konten AI" },
      {
        name: "description",
        content: "Audit kualitas video YouTube dengan checklist berbobot dan rekomendasi.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={ClipboardCheck}
        eyebrow="Quality Control"
        title="YT Audit"
        description="Periksa kesiapan video sebelum publikasi dengan checklist berbobot, skor, dan daftar prioritas perbaikan."
      />
      <ProjectWorkspace render={() => <AuditWorkspace />} />
    </>
  ),
});

const CRITERIA: Omit<AuditItem, "score" | "note">[] = [
  {
    criterionId: "title",
    category: "Packaging",
    title: "Judul jelas, menarik, dan sesuai isi",
    weight: 10,
  },
  {
    criterionId: "thumbnail",
    category: "Packaging",
    title: "Thumbnail mudah dipahami dan punya fokus visual",
    weight: 10,
  },
  {
    criterionId: "promise",
    category: "Packaging",
    title: "Judul dan thumbnail menyampaikan janji yang sama",
    weight: 10,
  },
  {
    criterionId: "hook",
    category: "Konten",
    title: "Hook awal langsung menarik perhatian",
    weight: 15,
  },
  {
    criterionId: "structure",
    category: "Konten",
    title: "Alur cerita atau urutan konten mudah diikuti",
    weight: 10,
  },
  {
    criterionId: "pacing",
    category: "Konten",
    title: "Pacing terjaga, tanpa jeda atau pengulangan yang tidak perlu",
    weight: 15,
  },
  {
    criterionId: "audio",
    category: "Teknis",
    title: "Suara jelas dan level audio konsisten",
    weight: 5,
  },
  {
    criterionId: "visual",
    category: "Teknis",
    title: "Visual, framing, dan kualitas gambar konsisten",
    weight: 5,
  },
  {
    criterionId: "captions",
    category: "Aksesibilitas",
    title: "Subtitle atau teks layar mudah dibaca",
    weight: 5,
  },
  {
    criterionId: "cta",
    category: "Engagement",
    title: "CTA relevan dan tidak mengganggu alur",
    weight: 5,
  },
  {
    criterionId: "audience",
    category: "Strategi",
    title: "Konten sesuai niche dan audiens target",
    weight: 5,
  },
  {
    criterionId: "metadata",
    category: "Strategi",
    title: "Deskripsi, tag, kategori, dan pengaturan audiens diperiksa",
    weight: 5,
  },
];

function makeAudit(title: string): YoutubeAudit {
  return {
    videoTitle: title,
    auditDate: new Date().toISOString().slice(0, 10),
    items: CRITERIA.map((item) => ({ ...item, score: 0, note: "" })),
  };
}

function AuditWorkspace() {
  const { active, updateActive } = useStudio();
  const audit = active?.youtubeAudit ?? null;

  if (!active) return null;

  const save = (next: YoutubeAudit) => updateActive({ youtubeAudit: next });
  const updateItem = (criterionId: string, patch: Partial<AuditItem>) => {
    if (!audit) return;
    save({
      ...audit,
      items: audit.items.map((item) =>
        item.criterionId === criterionId ? { ...item, ...patch } : item,
      ),
    });
  };

  const totalWeight = audit?.items.reduce((sum, item) => sum + item.weight, 0) ?? 0;
  const completedWeight =
    audit?.items.reduce(
      (sum, item) => sum + (item.score > 0 ? item.weight : 0),
      0,
    ) ?? 0;
  const weightedScore =
    audit && completedWeight > 0
      ? (audit.items.reduce((sum, item) => sum + item.score * item.weight, 0) /
          (completedWeight * 5)) *
        100
      : 0;
  const scoredCount = audit?.items.filter((item) => item.score > 0).length ?? 0;
  const weakItems = audit?.items.filter((item) => item.score > 0 && item.score <= 2) ?? [];
  const grade =
    scoredCount === 0
      ? "Belum dinilai"
      : weightedScore >= 85
        ? "Siap ditinjau"
        : weightedScore >= 70
          ? "Perlu penyempurnaan"
          : "Perlu revisi";

  const reset = () => {
    if (!audit) return;
    save(makeAudit(audit.videoTitle));
    toast.success("Checklist audit direset");
  };

  return (
    <div className="space-y-6">
      {!audit ? (
        <Panel title="Mulai audit video">
          <p className="mb-4 text-sm text-muted-foreground">
            Buat checklist untuk proyek aktif. Setiap kriteria dinilai 1–5; nilai 0 berarti belum
            diperiksa.
          </p>
          <Button
            variant="hero"
            onClick={() => {
              save(makeAudit(active.youtubePackage?.title || active.name));
              toast.success("Checklist audit dibuat");
            }}
          >
            <Plus /> Buat checklist audit
          </Button>
        </Panel>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="outline">Audit manual · bukan skor resmi YouTube</Badge>
            <Button variant="outline" size="sm" onClick={reset}>
              <RotateCcw /> Reset checklist
            </Button>
          </div>

          <Panel title="Identitas audit">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Judul video">
                <Input
                  value={audit.videoTitle}
                  onChange={(event) =>
                    save({ ...audit, videoTitle: event.target.value })
                  }
                />
              </Field>
              <Field label="Tanggal audit">
                <Input
                  type="date"
                  value={audit.auditDate}
                  onChange={(event) =>
                    save({ ...audit, auditDate: event.target.value })
                  }
                />
              </Field>
            </div>
          </Panel>

          <div className="grid gap-3 sm:grid-cols-3">
            <Panel>
              <p className="text-xs text-muted-foreground">Skor berbobot</p>
              <p className="mt-1 text-3xl font-semibold">{weightedScore.toFixed(1)}%</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Dari kriteria yang sudah dinilai
              </p>
            </Panel>
            <Panel>
              <p className="text-xs text-muted-foreground">Kriteria diperiksa</p>
              <p className="mt-1 text-3xl font-semibold">
                {scoredCount}/{audit.items.length}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Bobot diperiksa: {completedWeight}/{totalWeight}
              </p>
            </Panel>
            <Panel>
              <p className="text-xs text-muted-foreground">Status rekomendasi</p>
              <p className="mt-1 text-lg font-semibold">{grade}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {weakItems.length} kriteria bernilai 1–2
              </p>
            </Panel>
          </div>

          {["Packaging", "Konten", "Teknis", "Aksesibilitas", "Engagement", "Strategi"].map(
            (category) => {
              const items = audit.items.filter((item) => item.category === category);
              if (!items.length) return null;
              return (
                <Panel key={category} title={category}>
                  <div className="space-y-4">
                    {items.map((item) => (
                      <div
                        key={item.criterionId}
                        className="grid gap-3 rounded-lg border border-border p-3 md:grid-cols-[1fr_110px]"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium">{item.title}</p>
                            <Badge variant="secondary">Bobot {item.weight}</Badge>
                          </div>
                          <Input
                            className="mt-2"
                            value={item.note}
                            onChange={(event) =>
                              updateItem(item.criterionId, { note: event.target.value })
                            }
                            placeholder="Catatan temuan / tindakan perbaikan (opsional)"
                          />
                        </div>
                        <Field label="Skor (0–5)">
                          <Input
                            type="number"
                            min="0"
                            max="5"
                            step="1"
                            value={item.score}
                            onChange={(event) =>
                              updateItem(item.criterionId, {
                                score: Math.min(
                                  5,
                                  Math.max(0, Math.round(Number(event.target.value) || 0)),
                                ),
                              })
                            }
                          />
                        </Field>
                      </div>
                    ))}
                  </div>
                </Panel>
              );
            },
          )}

          <Panel title="Prioritas perbaikan">
            {weakItems.length ? (
              <ul className="list-disc space-y-2 pl-5 text-sm">
                {weakItems.map((item) => (
                  <li key={item.criterionId}>
                    <strong>{item.title}</strong> — skor {item.score}/5.
                    {item.note
                      ? ` Catatan: ${item.note}`
                      : " Tambahkan catatan tindakan agar revisi lebih terarah."}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada kriteria bernilai rendah. Nilai seluruh kriteria agar hasil audit lebih
                lengkap.
              </p>
            )}
          </Panel>
        </>
      )}
      <Panel title="Batasan audit">
        <p className="text-sm text-muted-foreground">
          Checklist ini adalah kerangka quality control internal untuk membantu konsistensi
          produksi. Skor dan rekomendasi bukan penilaian algoritma YouTube, bukan prediksi views,
          dan belum mengambil data channel/video secara otomatis.
        </p>
      </Panel>
    </div>
  );
}
