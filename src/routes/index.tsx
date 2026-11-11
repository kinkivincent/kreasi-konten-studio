import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Download, FolderPlus, Trash2 } from "lucide-react";
import heroImg from "@/assets/studio-hero.jpg";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Field, Panel } from "@/components/studio/workspace";
import { productionNav, publishNav } from "@/components/studio/nav";
import { useStudio } from "@/lib/studio-store";
import { getNextStep, getProgressPercent, getWorkflow } from "@/lib/workflow";
import { downloadText, projectToMarkdown, slugify } from "@/lib/export";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Studio Konten AI" },
      {
        name: "description",
        content:
          "Kelola proyek video pendek dari ide, naskah, adegan, hingga prompt gambar dan video dengan AI.",
      },
      { property: "og:title", content: "Dashboard — Studio Konten AI" },
      {
        property: "og:description",
        content:
          "Alur produksi konten Shorts berbahasa Indonesia: Ide → Naskah → Adegan → Prompt Gambar → Prompt Video.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const TOOL_DESCRIPTIONS: Record<string, string> = {
  "/ide": "Temukan ide berpotensi viral sesuai niche & audiens.",
  "/naskah": "Naskah Shorts dengan hook, segmen bertiming, dan CTA.",
  "/adegan": "Pecah naskah jadi adegan visual siap produksi.",
  "/prompt-gambar": "Prompt gambar konsisten per adegan.",
  "/prompt-video": "Prompt gerak kamera & subjek untuk image-to-video.",
  "/voice-over": "Skrip VO Bahasa Indonesia dengan arahan intonasi.",
  "/thumbnail": "Konsep thumbnail + editor teks overlay & unduh PNG.",
  "/seo": "Judul, deskripsi, tag, dan hashtag YouTube.",
};

function Dashboard() {
  const { hydrated, projects, active, setActive, createProject, loadDemo, deleteProject } =
    useStudio();
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const steps = getWorkflow(active);
  const next = getNextStep(active);
  const progress = getProgressPercent(active);
  const totalDuration = active?.scenes.reduce((a, s) => a + s.durationSec, 0) ?? 0;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-border">
        <img
          src={heroImg}
          alt="Studio produksi gelap dengan lampu sorot hangat dan ponsel di tripod"
          width={1600}
          height={768}
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/10" />
        <div className="relative max-w-2xl p-6 md:p-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-primary">
            Studio Konten AI
          </p>
          <h1 className="mt-2 font-display text-5xl leading-[0.9] tracking-wide md:text-7xl">
            Dari ide ke video, <span className="text-gradient-ember">satu alur.</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm text-muted-foreground md:text-base">
            Produksi YouTube Shorts berbahasa Indonesia: temukan ide viral, tulis naskah, pecah
            adegan, lalu siapkan prompt gambar dan video — semuanya dibuat oleh Lovable AI.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {active && next ? (
              <Button asChild variant="hero" size="lg">
                <Link to={next.path}>
                  Lanjutkan: {next.label} <ArrowRight />
                </Link>
              </Button>
            ) : (
              <Button asChild variant="hero" size="lg">
                <Link to="/ide">
                  Mulai dari ide <ArrowRight />
                </Link>
              </Button>
            )}
            {hydrated && !projects.some((p) => p.isDemo) && (
              <Button variant="glass" size="lg" onClick={loadDemo}>
                Lihat contoh proyek <Badge variant="demo">Demo</Badge>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Workflow pipeline */}
      <Panel
        title={active ? `Alur produksi · ${active.name}` : "Alur produksi"}
        aside={
          active && (
            <span className="font-mono text-xs text-muted-foreground">{progress}% selesai</span>
          )
        }
      >
        {active && <Progress value={progress} className="mb-5 h-1.5" />}
        <ol className="grid gap-3 sm:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.key}>
              <Link
                to={s.path}
                className={cn(
                  "group relative flex h-full flex-col rounded-xl border p-4 transition-colors",
                  s.done
                    ? "border-success/40 bg-success/5"
                    : next?.key === s.key && active
                      ? "border-primary/60 bg-primary/10 shadow-glow"
                      : "border-border bg-surface hover:border-primary/40",
                )}
              >
                <span className="flex items-center justify-between">
                  <span className="font-display text-3xl text-muted-foreground">0{i + 1}</span>
                  {s.done && <Check className="size-4 text-success" />}
                </span>
                <span className="mt-1 font-semibold">{s.label}</span>
                <span className="mt-1 text-xs text-muted-foreground">
                  {s.done
                    ? "Selesai"
                    : next?.key === s.key && active
                      ? "Langkah berikutnya"
                      : "Belum"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {active && (
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Ide tersimpan" value={active.ideas.length} />
            <Stat label="Adegan" value={active.scenes.length} />
            <Stat
              label="Prompt gambar & video"
              value={active.imagePrompts.length + active.videoPrompts.length}
            />
            <Stat label="Estimasi durasi" value={`${Math.round(totalDuration)} dtk`} />
          </div>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Projects */}
        <Panel
          title="Proyek kamu"
          aside={
            <span className="font-mono text-xs text-muted-foreground">
              {projects.length} proyek
            </span>
          }
        >
          {!hydrated ? null : projects.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada proyek. Buat proyek baru di samping, atau lihat contoh proyek DEMO.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {projects.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                  <button onClick={() => setActive(p.id)} className="min-w-0 flex-1 text-left">
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "truncate font-semibold",
                          p.id === active?.id && "text-primary",
                        )}
                      >
                        {p.name}
                      </span>
                      {p.isDemo && <Badge variant="demo">Demo</Badge>}
                      {p.id === active?.id && <Badge variant="outline">Aktif</Badge>}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {p.niche || "Tanpa niche"} · {getProgressPercent(p)}% alur selesai
                    </span>
                  </button>
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => downloadText(`${slugify(p.name)}.md`, projectToMarkdown(p))}
                    aria-label={`Ekspor ${p.name}`}
                  >
                    <Download /> Ekspor
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (window.confirm(`Hapus proyek "${p.name}"?`)) deleteProject(p.id);
                    }}
                    aria-label={`Hapus ${p.name}`}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Proyek baru">
          <div className="space-y-4">
            <Field label="Nama proyek">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="mis. Seri Misteri Nusantara"
              />
            </Field>
            <Field label="Niche / topik">
              <Input
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="mis. sejarah, kuliner, finansial"
              />
            </Field>
            <Button
              variant="hero"
              className="w-full"
              onClick={() => {
                createProject(name, niche);
                setName("");
                setNiche("");
              }}
            >
              <FolderPlus /> Buat & jadikan aktif
            </Button>
          </div>
        </Panel>
      </div>

      {/* Tools */}
      <section>
        <h2 className="mb-4 font-display text-2xl tracking-wide">Semua alat</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[...productionNav, ...publishNav].map((t) => (
            <Link
              key={t.url}
              to={t.url}
              className="film-panel group p-4 transition-colors hover:border-primary/50"
            >
              <t.icon className="mb-3 size-5 text-primary" />
              <p className="font-semibold">
                {t.step && (
                  <span className="mr-1.5 font-mono text-xs text-muted-foreground">0{t.step}</span>
                )}
                {t.title}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{TOOL_DESCRIPTIONS[t.url]}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-3">
      <p className="font-display text-3xl leading-none">{value}</p>
      <p className="mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}
