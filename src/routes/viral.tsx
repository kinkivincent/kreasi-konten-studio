import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, Search, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  EmptyResult,
  PageHeader,
  Panel,
  ProjectWorkspace,
} from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";

export const Route = createFileRoute("/viral")({
  head: () => ({
    meta: [
      { title: "YT Viral — Studio Konten AI" },
      {
        name: "description",
        content: "Tinjau ide konten, hook, dan skor potensi viral berbasis AI.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Flame}
        eyebrow="Content Growth"
        title="YT Viral"
        description="Bandingkan ide yang tersimpan, prioritaskan hook, dan pilih konsep yang paling kuat untuk diproduksi."
      />
      <ProjectWorkspace render={() => <ViralWorkspace />} />
    </>
  ),
});

function ViralWorkspace() {
  const { active } = useStudio();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"score" | "recent">("score");

  if (!active) return null;

  const ideas = active.ideas;
  const searchTerm = query.trim().toLowerCase();
  const filtered = ideas
    .filter(
      (idea) =>
        !searchTerm ||
        [idea.title, idea.hook, idea.premise, idea.angle].some((value) =>
          value.toLowerCase().includes(searchTerm),
        ),
    )
    .sort((a, b) =>
      sort === "score"
        ? b.viralScore - a.viralScore
        : ideas.indexOf(a) - ideas.indexOf(b),
    );
  const top = filtered[0];
  const average = ideas.length
    ? ideas.reduce((sum, idea) => sum + idea.viralScore, 0) / ideas.length
    : 0;
  const highest = ideas.length
    ? Math.max(...ideas.map((idea) => idea.viralScore))
    : "—";

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel>
          <p className="text-xs text-muted-foreground">Ide tersimpan</p>
          <p className="mt-1 text-3xl font-semibold">{ideas.length}</p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted-foreground">Rata-rata skor AI</p>
          <p className="mt-1 text-3xl font-semibold">{average.toFixed(0)}</p>
        </Panel>
        <Panel>
          <p className="text-xs text-muted-foreground">Skor tertinggi</p>
          <p className="mt-1 text-3xl font-semibold">{highest}</p>
        </Panel>
      </div>

      <Panel title="Penyaringan ide">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul, hook, atau premis..."
            />
          </div>
          <select
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            value={sort}
            onChange={(event) => setSort(event.target.value as "score" | "recent")}
            aria-label="Urutkan ide"
          >
            <option value="score">Skor tertinggi</option>
            <option value="recent">Urutan tersimpan</option>
          </select>
        </div>
      </Panel>

      {!filtered.length ? (
        <EmptyResult
          icon={Sparkles}
          text={
            ideas.length
              ? "Tidak ada ide yang cocok dengan pencarian."
              : "Belum ada ide tersimpan di proyek ini. Buat ide di AI Story Director, lalu evaluasi dan bandingkan di sini."
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((idea, index) => (
            <article
              key={idea.title + idea.hook}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge variant="outline">#{index + 1}</Badge>
                    {idea.theme && (
                      <Badge variant="secondary">{idea.theme}</Badge>
                    )}
                    <Badge variant="outline">{idea.format}</Badge>
                  </div>
                  <h3 className="font-semibold">{idea.title}</h3>
                </div>
                <div className="text-right">
                  <p className="flex items-center gap-1 text-2xl font-bold">
                    <Flame className="size-4 text-primary" />
                    {idea.viralScore}
                  </p>
                  <p className="text-[10px] text-muted-foreground">skor AI</p>
                </div>
              </div>
              <blockquote className="mt-3 border-l-2 border-primary pl-3 text-sm italic">
                {idea.hook}
              </blockquote>
              <p className="mt-3 text-sm text-muted-foreground">
                {idea.premise || idea.angle}
              </p>
              {idea.reason && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Alasan penilaian: {idea.reason}
                </p>
              )}
              {active.selectedIdea?.title === idea.title && (
                <Badge className="mt-3" variant="default">
                  Ide terpilih
                </Badge>
              )}
            </article>
          ))}
        </div>
      )}

      <Panel title="Langkah berikutnya">
        <p className="mb-3 text-sm text-muted-foreground">
          {top
            ? "Pilih konsep yang paling sesuai dengan audiens dan kapasitas produksi. Skor AI hanya heuristik, bukan prediksi viral atau jaminan views."
            : "Mulai dengan membuat beberapa ide terlebih dahulu."}
        </p>
        <Button asChild variant="hero">
          <Link to="/ide">Buka AI Story Director</Link>
        </Button>
      </Panel>
      <p className="text-xs text-muted-foreground">
        Catatan: skor viral berasal dari penilaian AI pada saat ide dibuat. Modul ini
        tidak mengambil tren real-time dari YouTube atau platform sosial.
      </p>
    </div>
  );
}
