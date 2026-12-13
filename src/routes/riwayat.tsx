import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Download, FolderOpen, History, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NicheBadge, PageHeader, Panel } from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import { NICHE_KEYS, NICHES, type NicheKey } from "@/lib/niches";
import { getNextStep, getProgressPercent, getWorkflow } from "@/lib/workflow";
import { downloadText, projectToMarkdown, slugify } from "@/lib/export";
import type { Project } from "@/lib/studio-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/riwayat")({
  head: () => ({
    meta: [
      { title: "Riwayat Proyek — Studio Konten AI" },
      {
        name: "description",
        content:
          "Buka dan lanjutkan proyek Oren Shorts, Mukbang Studio, dan topik bebas yang tersimpan di browser ini.",
      },
      { property: "og:title", content: "Riwayat Proyek — Studio Konten AI" },
      {
        property: "og:description",
        content: "Riwayat proyek video pendek, dipisah per niche.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

type Tab = NicheKey | "semua";

function HistoryPage() {
  const { hydrated, projects, active, setActive, deleteProject } = useStudio();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("oren");
  const [q, setQ] = useState("");

  const count = (k: Tab) => projects.filter((p) => k === "semua" || p.nicheKey === k).length;
  const query = q.trim().toLowerCase();
  const list = projects
    .filter((p) => tab === "semua" || p.nicheKey === tab)
    .filter(
      (p) =>
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.selectedIdea?.title.toLowerCase().includes(query) ||
        p.script?.title.toLowerCase().includes(query),
    )
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const open = (p: Project) => {
    setActive(p.id);
    navigate({ to: getNextStep(p)?.path ?? "/ide" });
  };

  return (
    <>
      <PageHeader
        icon={History}
        eyebrow="Riwayat"
        title="Riwayat Proyek"
        description="Semua proyek beserta judul, ide, naskah, adegan, dan prompt-nya. Buka untuk melanjutkan dari langkah terakhir."
      />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <TabsList className="h-auto flex-wrap">
            {NICHE_KEYS.map((k) => (
              <TabsTrigger key={k} value={k}>
                {NICHES[k].label} <span className="ml-1.5 font-mono text-[10px]">{count(k)}</span>
              </TabsTrigger>
            ))}
            <TabsTrigger value="semua">
              Semua <span className="ml-1.5 font-mono text-[10px]">{count("semua")}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative md:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari judul proyek atau ide"
            aria-label="Cari proyek"
            className="pl-9"
          />
        </div>
      </div>

      {!hydrated ? null : list.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">
            {query
              ? "Tidak ada proyek yang cocok dengan pencarian."
              : `Belum ada proyek ${tab === "semua" ? "" : NICHES[tab].label}. Buat dari Dashboard.`}
          </p>
        </Panel>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((p) => {
            const steps = getWorkflow(p);
            const pct = getProgressPercent(p);
            return (
              <li
                key={p.id}
                className={cn(
                  "film-panel flex flex-col p-5",
                  p.id === active?.id && "border-primary/60",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <NicheBadge project={p} />
                  <Badge variant={p.isDemo ? "demo" : "signal"}>{p.isDemo ? "DEMO" : "LIVE"}</Badge>
                  {p.id === active?.id && <Badge variant="outline">Aktif</Badge>}
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                    {new Date(p.updatedAt || p.createdAt).toLocaleString("id-ID", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-bold leading-snug">{p.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {p.selectedIdea ? `Ide: ${p.selectedIdea.title}` : "Belum ada ide terpilih"}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {steps.map((s) => (
                    <span
                      key={s.key}
                      className={cn(
                        "rounded-md border px-1.5 py-0.5 text-[10px]",
                        s.done
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-border text-muted-foreground",
                      )}
                    >
                      {s.label}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <Progress value={pct} className="h-1.5 flex-1" />
                  <span className="font-mono text-[11px] text-muted-foreground">{pct}%</span>
                </div>
                <p className="mt-2 font-mono text-[11px] text-muted-foreground">
                  {p.ideas.length} ide · {p.scenes.length} adegan · {p.imagePrompts.length} prompt
                  gambar · {p.videoPrompts.length} prompt video
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="hero" size="sm" onClick={() => open(p)}>
                    <FolderOpen /> {pct === 100 ? "Buka" : "Lanjutkan"}
                  </Button>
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
                    className="ml-auto"
                    onClick={() => {
                      if (window.confirm(`Hapus proyek "${p.name}"?`)) deleteProject(p.id);
                    }}
                    aria-label={`Hapus ${p.name}`}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 text-xs text-muted-foreground">
        Proyek tersimpan di browser ini saja (penyimpanan lokal). Tidak muncul di perangkat lain dan
        hilang bila data browser dihapus — gunakan tombol Ekspor untuk cadangan.
      </p>
    </>
  );
}
