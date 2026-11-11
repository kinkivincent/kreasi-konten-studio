import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Copy,
  FolderPlus,
  Loader2,
  Sparkles,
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
import { useStudio } from "@/lib/studio-store";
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
  hint?: string;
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
        Lovable AI sedang menulis… biasanya 10–40 detik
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

export function DemoNotice() {
  const { active } = useStudio();
  if (!active?.isDemo) return null;
  return (
    <div className="mb-6 flex items-center gap-3 rounded-xl border border-demo/40 bg-demo/10 p-3 text-sm">
      <Badge variant="demo">Demo</Badge>
      <span className="text-muted-foreground">
        Isi proyek ini adalah contoh tulisan manual, bukan hasil AI. Tekan tombol buat untuk
        menggantinya dengan hasil AI asli.
      </span>
    </div>
  );
}

/** Renders children only when a project is active; otherwise offers to create one. */
export function RequireProject({ children }: { children: ReactNode }) {
  const { hydrated, active, createProject, loadDemo } = useStudio();
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  if (!hydrated) return <GeneratingSkeleton rows={2} />;
  if (active) return <>{children}</>;
  return (
    <div className="film-panel mx-auto max-w-xl p-6">
      <FolderPlus className="mb-3 size-8 text-primary" />
      <h2 className="font-display text-3xl tracking-wide">Mulai proyek dulu</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        Semua hasil tiap alat disimpan dalam satu proyek video.
      </p>
      <div className="space-y-4">
        <Field label="Nama proyek">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="mis. Seri Fakta Sejarah Jawa"
          />
        </Field>
        <Field label="Niche / topik">
          <Input
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="mis. sejarah, kuliner, teknologi"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="hero" onClick={() => createProject(name, niche)}>
            Buat proyek
          </Button>
          <Button variant="glass" onClick={loadDemo}>
            Muat contoh{" "}
            <Badge variant="demo" className="ml-1">
              Demo
            </Badge>
          </Button>
        </div>
      </div>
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
      {active ? <div key={active.id}>{render(active.id)}</div> : null}
    </RequireProject>
  );
}
