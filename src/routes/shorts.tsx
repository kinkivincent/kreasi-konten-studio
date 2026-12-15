import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CircleAlert, Clapperboard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CopyButton,
  PageHeader,
  Panel,
  ProjectWorkspace,
} from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";

export const Route = createFileRoute("/shorts")({
  head: () => ({
    meta: [
      { title: "YT Shorts — Studio Konten AI" },
      {
        name: "description",
        content:
          "Periksa kesiapan format, durasi, hook, adegan, dan aset YouTube Shorts.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Clapperboard}
        eyebrow="Short-form Production"
        title="YT Shorts"
        description="Checklist pra-publikasi untuk memastikan proyek siap sebagai video pendek vertikal."
      />
      <ProjectWorkspace render={() => <ShortsWorkspace />} />
    </>
  ),
});

function ShortsWorkspace() {
  const { active } = useStudio();
  if (!active) return null;

  const sceneDuration = active.scenes.reduce(
    (sum, scene) => sum + scene.durationSec,
    0,
  );
  const ratioOk = active.videoFormat.includes("9:16");
  const durationOk =
    active.targetDurationSec >= 1 && active.targetDurationSec <= 180;
  const checks = [
    {
      label: "Format vertikal 9:16",
      detail: active.videoFormat,
      ok: ratioOk,
      path: "/ide" as const,
    },
    {
      label: "Durasi target sesuai Shorts (maks. 3 menit)",
      detail: `${active.targetDurationSec} detik`,
      ok: durationOk,
      path: "/ide" as const,
    },
    {
      label: "Ide dan hook tersedia",
      detail: active.selectedIdea
        ? active.selectedIdea.hook
        : "Belum memilih ide",
      ok: !!active.selectedIdea?.hook.trim(),
      path: "/ide" as const,
    },
    {
      label: "Naskah tersedia",
      detail: active.script
        ? `${active.script.segments.length} segmen naskah`
        : "Belum dibuat",
      ok: !!active.script,
      path: "/naskah" as const,
    },
    {
      label: "Breakdown adegan tersedia",
      detail: active.scenes.length
        ? `${active.scenes.length} adegan · ${sceneDuration.toFixed(0)} detik`
        : "Belum dibuat",
      ok: active.scenes.length > 0,
      path: "/adegan" as const,
    },
    {
      label: "Prompt gambar tersedia",
      detail: `${active.imagePrompts.length} prompt`,
      ok: active.imagePrompts.length > 0,
      path: "/prompt-gambar" as const,
    },
    {
      label: "Prompt gerak video tersedia",
      detail: `${active.videoPrompts.length} prompt`,
      ok: active.videoPrompts.length > 0,
      path: "/prompt-video" as const,
    },
    {
      label: "Voice-over tersedia",
      detail: active.voiceOver
        ? `${active.voiceOver.lines.length} baris VO`
        : "Belum dibuat",
      ok: !!active.voiceOver,
      path: "/voice-over" as const,
    },
    {
      label: "Paket metadata publikasi tersedia",
      detail: active.youtubePackage?.title || "Belum disiapkan",
      ok: !!active.youtubePackage?.title,
      path: "/package" as const,
    },
  ];
  const passed = checks.filter((item) => item.ok).length;
  const report = [
    `YT SHORTS PREFLIGHT — ${active.name}`,
    `Format: ${active.videoFormat}`,
    `Durasi target: ${active.targetDurationSec} detik`,
    `Durasi total adegan: ${sceneDuration.toFixed(1)} detik`,
    `Kesiapan: ${passed}/${checks.length}`,
    "",
    ...checks.map(
      (item) =>
        `${item.ok ? "[OK]" : "[TODO]"} ${item.label} — ${item.detail}`,
    ),
    "",
    "Catatan: checklist ini memeriksa kesiapan proyek, bukan merender atau mengunggah MP4.",
  ].join("\n");

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-xs text-muted-foreground">Checklist selesai</p>
          <p className="mt-1 text-3xl font-semibold">
            {passed}/{checks.length}
          </p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted-foreground">Durasi target</p>
          <p className="mt-1 text-3xl font-semibold">
            {active.targetDurationSec}s
          </p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted-foreground">Durasi adegan</p>
          <p className="mt-1 text-3xl font-semibold">
            {sceneDuration.toFixed(0)}s
          </p>
        </Panel>
      </div>

      <Panel title="Pemeriksaan kesiapan Shorts">
        <div className="space-y-3">
          {checks.map((item) => (
            <div
              key={item.label}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3"
            >
              {item.ok ? (
                <Check className="size-5 text-success" />
              ) : (
                <CircleAlert className="size-5 text-warning" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <Badge variant={item.ok ? "secondary" : "outline"}>
                {item.ok ? "OK" : "Perlu dilengkapi"}
              </Badge>
              {!item.ok && (
                <Button asChild size="sm" variant="outline">
                  <Link to={item.path}>Buka</Link>
                </Button>
              )}
            </div>
          ))}
        </div>
      </Panel>

      {sceneDuration > 0 &&
        Math.abs(sceneDuration - active.targetDurationSec) >
          Math.max(5, active.targetDurationSec * 0.2) && (
          <Panel title="Periksa durasi adegan">
            <p className="text-sm text-muted-foreground">
              Total durasi breakdown berbeda cukup jauh dari durasi target.
              Sesuaikan timing adegan sebelum produksi.
            </p>
          </Panel>
        )}

      <Panel title="Ekspor laporan preflight">
        <p className="mb-3 text-sm text-muted-foreground">
          Salin checklist kesiapan sebagai catatan produksi.
        </p>
        <CopyButton text={report} label="Salin laporan Shorts" />
      </Panel>
      <p className="text-xs text-muted-foreground">
        Modul ini memvalidasi materi dan metadata proyek. Pembuatan file video,
        encoding, preview playback, dan upload otomatis belum terhubung.
      </p>
    </div>
  );
}
