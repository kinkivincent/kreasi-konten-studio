import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Download,
  FolderPlus,
  History,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import heroImg from "@/assets/studio-hero.jpg";
import orenImg from "@/assets/niche-oren.jpg";
import mukbangImg from "@/assets/niche-mukbang.jpg";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { NewProjectForm, NicheBadge, Panel } from "@/components/studio/workspace";
import { historyNav, productionNav, publishNav } from "@/components/studio/nav";
import { useStudio } from "@/lib/studio-store";
import { NICHES, getNicheHistory, storiesToday } from "@/lib/niches";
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
          "Produksi video pendek Oyen Shorts dan Mukbang Studio: dari ide cerita sampai prompt, voice-over, dan SEO dengan AI.",
      },
      { property: "og:title", content: "Dashboard — Studio Konten AI" },
      {
        property: "og:description",
        content:
          "Studio Oyen Shorts & Mukbang Studio: ide cerita, naskah, adegan, prompt gambar & video, voice-over, dan SEO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const TOOL_DESCRIPTIONS: Record<string, string> = {
  "/ide": "Ide cerita per niche: premis, konflik, alur, ending.",
  "/naskah": "Naskah Shorts dengan hook, segmen bertiming, dan CTA.",
  "/adegan": "Pecah naskah jadi adegan visual siap produksi.",
  "/prompt-gambar": "Prompt gambar konsisten per adegan.",
  "/prompt-video": "Prompt gerak kamera & subjek untuk image-to-video.",
  "/voice-over": "Skrip VO Bahasa Indonesia dengan arahan intonasi.",
  "/thumbnail": "Konsep thumbnail + editor teks overlay & unduh PNG.",
  "/riwayat": "Semua proyek, dipisah per niche.",
  "/seo": "Judul, deskripsi, tag, dan hashtag YouTube.",
  "/viral": "Bandingkan ide dan skor potensi viral berbasis AI.",
  "/shorts": "Checklist kesiapan format dan aset YouTube Shorts.",
};

function Dashboard() {
  const { hydrated, projects, active, setActive, loadDemo, deleteProject } = useStudio();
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
            Oyen & Mukbang, <span className="text-gradient-ember">satu studio.</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm text-muted-foreground md:text-base">
            Produksi YouTube Shorts berbahasa Indonesia: ide cerita, naskah, adegan, prompt gambar &
            video, naskah voice-over, sampai SEO — teks dibuat melalui Gemini API.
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

      {/* Niche studios */}
      <section aria-label="Pilih studio" className="grid gap-4 lg:grid-cols-[1fr_1fr_0.8fr]">
        <NicheStudioCard nicheKey="oren" image={orenImg} />
        <NicheStudioCard nicheKey="mukbang" image={mukbangImg} />
        <Link
          to="/riwayat"
          className="film-panel group flex flex-col justify-between p-5 transition-colors hover:border-primary/50"
        >
          <div>
            <History className="mb-3 size-6 text-primary" />
            <h2 className="font-display text-3xl tracking-wide">Riwayat Proyek</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Buka dan lanjutkan proyek sebelumnya, dipisah per niche.
            </p>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {(["oren", "mukbang", "lainnya"] as const).map((k) => (
              <div key={k} className="rounded-lg border border-border bg-surface p-2">
                <p className="font-display text-2xl leading-none">
                  {hydrated ? getNicheHistory(projects, k).length : "–"}
                </p>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                  {NICHES[k].label}
                </p>
              </div>
            ))}
          </div>
          <span className="mt-4 flex items-center gap-1 text-sm font-semibold text-primary">
            Lihat riwayat
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
      </section>

      {/* Workflow pipeline */}
      <Panel
        title={active ? `Alur produksi · ${active.name}` : "Alur produksi"}
        aside={
          active && (
            <span className="flex items-center gap-2">
              <NicheBadge project={active} />
              <span className="font-mono text-xs text-muted-foreground">{progress}% selesai</span>
            </span>
          )
        }
      >
        {active && <Progress value={progress} className="mb-5 h-1.5" />}
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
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

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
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
              {projects.slice(0, 6).map((p) => (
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
                      <NicheBadge project={p} />
                      {p.id === active?.id && <Badge variant="outline">Aktif</Badge>}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {p.selectedIdea?.title ?? "Belum ada ide terpilih"} · {getProgressPercent(p)}%
                      alur selesai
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
          {projects.length > 6 && (
            <Button asChild variant="link" className="mt-2 h-auto px-0">
              <Link to="/riwayat">
                Lihat semua {projects.length} proyek <ArrowRight />
              </Link>
            </Button>
          )}
        </Panel>

        <Panel title="Proyek baru">
          <NewProjectForm />
        </Panel>
      </div>

      {/* Tools */}
      <section>
        <h2 className="mb-4 font-display text-2xl tracking-wide">Semua alat</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[...productionNav, ...publishNav, historyNav].map((t) => (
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

function NicheStudioCard({ nicheKey, image }: { nicheKey: "oren" | "mukbang"; image: string }) {
  const { hydrated, projects, dailyTarget, setDailyTarget, createProject, setActive } = useStudio();
  const navigate = useNavigate();
  const info = NICHES[nicheKey];
  const history = hydrated ? getNicheHistory(projects, nicheKey) : [];
  const latest = history[0];
  const target = dailyTarget[nicheKey];
  const done = hydrated ? storiesToday(projects, nicheKey, Date.now()) : 0;
  const setTarget = (n: number) =>
    setDailyTarget({ ...dailyTarget, [nicheKey]: Math.min(20, Math.max(1, n)) });

  const start = () => {
    const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short" });
    createProject(`${info.label} · ${date} #${done + 1}`, "", { nicheKey });
    navigate({ to: "/ide" });
  };

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-2xl border",
        nicheKey === "oren" ? "border-oren/40" : "border-mukbang/40",
      )}
    >
      <img
        src={image}
        alt={
          nicheKey === "oren" ? "Oyen, anak kucing oranye bersyal merah" : "Hidangan mukbang pedas"
        }
        width={1280}
        height={768}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/20" />
      <div className="relative flex h-full flex-col p-5">
        <Badge variant={nicheKey} className="w-fit">
          Niche
        </Badge>
        <h2 className="mt-2 font-display text-4xl leading-none tracking-wide">{info.label}</h2>
        <p className="mt-1 max-w-[16rem] text-sm text-muted-foreground">{info.tagline}</p>

        <div className="mt-4 max-w-[17rem] rounded-lg border border-border bg-background/70 p-3 backdrop-blur">
          <div className="flex items-center justify-between text-xs">
            <span className="uppercase tracking-wider text-muted-foreground">
              Produksi hari ini
            </span>
            <span className="font-mono">
              {done}/{target} cerita
            </span>
          </div>
          <Progress value={Math.min(100, (done / target) * 100)} className="mt-2 h-1.5" />
          <div className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
            Target harian
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              onClick={() => setTarget(target - 1)}
              aria-label={`Kurangi target ${info.label}`}
            >
              <Minus className="size-3" />
            </Button>
            <span className="w-4 text-center font-mono text-foreground">{target}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-6"
              onClick={() => setTarget(target + 1)}
              aria-label={`Tambah target ${info.label}`}
            >
              <Plus className="size-3" />
            </Button>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <Button variant="hero" size="sm" onClick={start}>
            <FolderPlus /> Cerita baru
          </Button>
          {latest && (
            <Button
              variant="glass"
              size="sm"
              onClick={() => {
                setActive(latest.id);
                navigate({ to: getNextStep(latest)?.path ?? "/ide" });
              }}
            >
              Lanjutkan terakhir
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
