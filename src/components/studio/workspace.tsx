import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowRight,
  Cat,
  Check,
  Copy,
  FolderPlus,
  Loader2,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useStudio } from "@/lib/studio-store";
import {
  DEFAULT_DURATION_SEC,
  DEFAULT_VIDEO_FORMAT,
  DURATION_OPTIONS,
  NICHES,
  VIDEO_FORMATS,
  type NicheKey,
  type VideoFormat,
} from "@/lib/niches";
import type { ConsistencyReview, Project } from "@/lib/studio-types";
import { cn } from "@/lib/utils";
import type { NavPath } from "./nav";

export function PageHeader({
  icon: Icon,
  eyebrow,
  title,
  description,
  actions,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
          <Icon className="size-6" />
        </span>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
          <h1 className="font-display text-4xl leading-none tracking-wide md:text-5xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  children,
  className,
  aside,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <section className={cn("film-panel p-5", className)}>
      {(title || aside) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="font-display text-xl tracking-wide">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      {children}
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function GenerateButton({
  loading,
  onClick,
  children,
  disabled,
}: {
  loading: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="hero"
      size="lg"
      className="w-full"
      onClick={onClick}
      disabled={loading || disabled}
    >
      {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
      {loading ? "AI sedang bekerja…" : children}
    </Button>
  );
}

export function CopyButton({
  text,
  label = "Salin",
  className,
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="glass"
      size="sm"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          toast.success("Disalin ke clipboard");
          setTimeout(() => setCopied(false), 1500);
        } catch {
          toast.error("Gagal menyalin");
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {label}
    </Button>
  );
}

export function GeneratingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-live="polite" aria-label="Sedang membuat hasil">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="animate-shimmer h-24 rounded-xl border border-border bg-muted/40" />
      ))}
      <p className="text-center font-mono text-xs text-signal">
        Gemini sedang menulis dan memeriksa hasil…
      </p>
    </div>
  );
}

export function EmptyResult({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-border p-8 text-center">
      <div>
        <Icon className="mx-auto mb-3 size-8 text-muted-foreground" />
        <p className="max-w-sm text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

export function NeedsPrevious({ text, to, cta }: { text: string; to: NavPath; cta: string }) {
  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
      <p className="text-muted-foreground">{text}</p>
      <Button asChild variant="link" className="mt-1 h-auto px-0">
        <Link to={to}>
          {cta} <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}

export function NextStep({ to, label, ready }: { to: NavPath; label: string; ready: boolean }) {
  if (!ready) return null;
  return (
    <div className="mt-6 flex justify-end">
      <Button asChild variant="hero">
        <Link to={to}>
          Lanjut: {label} <ArrowRight />
        </Link>
      </Button>
    </div>
  );
}

/** Shows what the AI consistency check fixed before the result was displayed. */
export function ConsistencyNote({ review }: { review?: ConsistencyReview | undefined }) {
  if (!review) return null;
  if (!review.checked)
    return (
      <div className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs">
        Pemeriksaan konsistensi otomatis gagal dijalankan, jadi hasil ini belum dicek. Periksa
        alurnya manual atau tekan buat ulang.
      </div>
    );
  return (
    <details className="mb-4 rounded-xl border border-success/40 bg-success/5 p-3 text-xs">
      <summary className="cursor-pointer font-semibold text-success">
        Dicek konsistensinya oleh AI ·{" "}
        {review.fixes.length ? `${review.fixes.length} perbaikan` : "tidak ada kontradiksi"}
      </summary>
      {review.fixes.length > 0 && (
        <ul className="mt-2 list-inside list-disc space-y-0.5 text-muted-foreground">
          {review.fixes.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}
    </details>
  );
}

export function DemoNotice() {
  const { active } = useStudio();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const unavailable =
    path === "/prompt-gambar"
      ? "File gambar otomatis"
      : path === "/prompt-video"
        ? "File video otomatis"
        : path === "/voice-over"
          ? "File audio AI"
          : path === "/thumbnail"
            ? "Gambar latar AI otomatis"
            : null;
  return (
    <div className="mb-6 space-y-2 text-sm">
      {active?.isDemo ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-demo/40 bg-demo/10 p-3">
          <Badge variant="demo">DEMO</Badge>
          <span className="text-muted-foreground">
            Proyek contoh tulisan manual, bukan bukti hasil AI langsung.
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="signal">LIVE</Badge>
          <span className="text-muted-foreground">Pembuatan teks melalui Gemini API</span>
        </div>
      )}
      {unavailable && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">BELUM TERSEDIA</Badge>
          <span className="text-muted-foreground">
            {unavailable}. Hasil di halaman ini berupa{" "}
            {path === "/voice-over"
              ? "naskah narasi, bukan rekaman suara"
              : path === "/thumbnail"
                ? "konsep; editor PNG tetap tersedia"
                : "prompt teks, bukan file gambar/video"}
            .
          </span>
        </div>
      )}
    </div>
  );
}

/** Renders children only when a project is active; otherwise offers to create one. */
export function RequireProject({ children }: { children: ReactNode }) {
  const { hydrated, active, loadDemo } = useStudio();
  if (!hydrated) return <GeneratingSkeleton rows={2} />;
  if (active) return <>{children}</>;
  return (
    <div className="film-panel mx-auto max-w-2xl p-6">
      <FolderPlus className="mb-3 size-8 text-primary" />
      <h2 className="font-display text-3xl tracking-wide">Mulai proyek dulu</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        Pilih niche, lalu semua hasil tiap alat disimpan dalam satu proyek video.
      </p>
      <NewProjectForm />
      <div className="mt-4 border-t border-border pt-4">
        <Button variant="glass" size="sm" onClick={loadDemo}>
          Muat contoh{" "}
          <Badge variant="demo" className="ml-1">
            Demo
          </Badge>
        </Button>
      </div>
    </div>
  );
}

export function NicheBadge({
  project,
  className,
}: {
  project: Pick<Project, "nicheKey" | "includeOren" | "niche">;
  className?: string;
}) {
  const k = project.nicheKey;
  return (
    <Badge
      variant={k === "oren" ? "oren" : k === "mukbang" ? "mukbang" : "outline"}
      className={className}
    >
      {k === "lainnya" ? project.niche || NICHES.lainnya.label : NICHES[k].label}
      {k === "mukbang" && project.includeOren && " + Oren"}
    </Badge>
  );
}

const NICHE_CHOICES: { key: NicheKey; icon: LucideIcon }[] = [
  { key: "oren", icon: Cat },
  { key: "mukbang", icon: UtensilsCrossed },
  { key: "lainnya", icon: Sparkles },
];

/** Create-project form with the niche choice, used by the dashboard and empty workspaces. */
export function NewProjectForm({
  initialNiche = "oren",
  onCreated,
}: {
  initialNiche?: NicheKey;
  onCreated?: (p: Project) => void;
}) {
  const { createProject } = useStudio();
  const [nicheKey, setNicheKey] = useState<NicheKey>(initialNiche);
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState<(typeof DURATION_OPTIONS)[number]["value"]>(
    String(DEFAULT_DURATION_SEC) as "60",
  );
  const [format, setFormat] = useState<VideoFormat>(DEFAULT_VIDEO_FORMAT);
  const [includeOren, setIncludeOren] = useState(false);
  const needsTopic = nicheKey === "lainnya";

  const submit = () => {
    if (needsTopic && topic.trim().length < 2) {
      toast.error("Isi niche/topik minimal 2 karakter");
      return;
    }
    const p = createProject(name || `${NICHES[nicheKey].label} — proyek baru`, topic, {
      nicheKey,
      includeOren,
      targetDurationSec: Number(duration),
      videoFormat: format,
    });
    setName("");
    setTopic("");
    toast.success(`Proyek ${NICHES[nicheKey].label} dibuat dan dijadikan aktif`);
    onCreated?.(p);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Niche
        </Label>
        <div role="radiogroup" aria-label="Niche" className="mt-1.5 grid gap-2 sm:grid-cols-3">
          {NICHE_CHOICES.map(({ key, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={nicheKey === key}
              onClick={() => setNicheKey(key)}
              className={cn(
                "rounded-lg border p-3 text-left text-sm transition-colors",
                nicheKey === key
                  ? key === "oren"
                    ? "border-oren bg-oren/10"
                    : key === "mukbang"
                      ? "border-mukbang bg-mukbang/10"
                      : "border-primary bg-primary/10"
                  : "border-border bg-surface hover:border-primary/40",
              )}
            >
              <Icon
                className={cn(
                  "mb-1 size-4",
                  key === "oren"
                    ? "text-oren"
                    : key === "mukbang"
                      ? "text-mukbang"
                      : "text-primary",
                )}
              />
              <span className="block font-semibold">{NICHES[key].label}</span>
              <span className="block text-[11px] leading-snug text-muted-foreground">
                {NICHES[key].tagline}
              </span>
            </button>
          ))}
        </div>
      </div>
      <Field label="Nama proyek">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={
            nicheKey === "oren"
              ? "mis. Oren Cari Kerja — Eps 1"
              : nicheKey === "mukbang"
                ? "mis. Mukbang Seblak Level 10"
                : "mis. Seri Misteri Nusantara"
          }
        />
      </Field>
      <Field
        label={needsTopic ? "Niche / topik" : "Fokus topik (opsional)"}
        hint={needsTopic ? undefined : "Kosongkan agar AI bebas memilih sesuai tema."}
      >
        <Input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder={
            nicheKey === "oren"
              ? "mis. Oren di kantor, Oren liburan ke pantai"
              : nicheKey === "mukbang"
                ? "mis. jajanan pasar malam, ramyeon"
                : "mis. sejarah, kuliner, finansial"
          }
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Durasi video">
          <SimpleSelect
            value={duration}
            onChange={setDuration}
            options={DURATION_OPTIONS}
            ariaLabel="Durasi video"
          />
        </Field>
        <Field label="Format">
          <SimpleSelect
            value={format}
            onChange={setFormat}
            options={VIDEO_FORMATS}
            ariaLabel="Format video"
          />
        </Field>
      </div>
      {nicheKey === "mukbang" && (
        <label className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3 text-sm">
          <Switch
            checked={includeOren}
            onCheckedChange={setIncludeOren}
            aria-label="Libatkan Oren"
          />
          <span>
            <span className="font-semibold">Libatkan karakter Oren</span>
            <span className="block text-xs text-muted-foreground">
              Biasanya mati. Nyalakan hanya jika kamu ingin Oren yang melakukan mukbang.
            </span>
          </span>
        </label>
      )}
      <Button variant="hero" className="w-full" onClick={submit}>
        <FolderPlus /> Buat & jadikan aktif
      </Button>
    </div>
  );
}

/** Shows which project (and niche) the current tool is working on. */
export function ActiveProjectBar() {
  const { active } = useStudio();
  if (!active) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm">
      <span className="text-muted-foreground">Proyek:</span>
      <span className="font-semibold">{active.name}</span>
      <NicheBadge project={active} />
      <span className="font-mono text-xs text-muted-foreground">
        {active.videoFormat} · {active.targetDurationSec} dtk
      </span>
      <Button asChild variant="link" size="sm" className="ml-auto h-auto px-0">
        <Link to="/riwayat">Ganti proyek</Link>
      </Button>
    </div>
  );
}

export function SimpleSelect<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly T[] | readonly { value: T; label: string }[];
  ariaLabel: string;
}) {
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger aria-label={ariaLabel} className="bg-surface">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {opts.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Wraps a workspace so its local form state resets when the active project changes. */
export function ProjectWorkspace({ render }: { render: (projectId: string) => ReactNode }) {
  const { active } = useStudio();
  return (
    <RequireProject>
      <ActiveProjectBar />
      {active ? <div key={active.id}>{render(active.id)}</div> : null}
    </RequireProject>
  );
}
