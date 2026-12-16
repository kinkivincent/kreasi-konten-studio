import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Field,
  PageHeader,
  Panel,
  ProjectWorkspace,
  SimpleSelect,
} from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import type { PlanItem, PlanStatus } from "@/lib/studio-types";

export const Route = createFileRoute("/plan")({
  head: () => ({
    meta: [
      { title: "YT Plan — Studio Konten AI" },
      {
        name: "description",
        content: "Susun kalender konten dan antrean produksi Oren Shorts serta Mukbang.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={CalendarDays}
        eyebrow="Perencanaan Konten"
        title="YT Plan"
        description="Atur jadwal publikasi dan status produksi untuk setiap proyek. Data tersimpan di browser ini."
      />
      <ProjectWorkspace render={() => <PlanWorkspace />} />
    </>
  ),
});

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "in-progress", label: "Sedang diproduksi" },
  { value: "ready", label: "Siap dipublikasikan" },
  { value: "published", label: "Sudah dipublikasikan" },
] as const;

const FORMAT_OPTIONS = [
  "YouTube Shorts 9:16",
  "YouTube 16:9",
  "TikTok 9:16",
  "Instagram Reels 9:16",
] as const;

function localDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function PlanWorkspace() {
  const { active, updateActive } = useStudio();
  const [title, setTitle] = useState(active?.script?.title ?? active?.selectedIdea?.title ?? "");
  const [date, setDate] = useState(localDate());
  const [format, setFormat] = useState(active?.videoFormat ?? "YouTube Shorts 9:16");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setTitle(active?.script?.title ?? active?.selectedIdea?.title ?? "");
    setDate(localDate());
    setFormat(active?.videoFormat ?? "YouTube Shorts 9:16");
    setNotes("");
  }, [active?.id]);

  if (!active) return null;

  const items = active.plan ?? [];

  const addItem = () => {
    if (!title.trim()) {
      toast.error("Isi judul konten terlebih dahulu");
      return;
    }

    const item: PlanItem = {
      id: crypto.randomUUID(),
      title: title.trim(),
      publishDate: date,
      format,
      status: "draft",
      notes: notes.trim(),
    };

    updateActive({
      plan: [...items, item].sort((a, b) => a.publishDate.localeCompare(b.publishDate)),
    });
    setTitle("");
    setNotes("");
    toast.success("Konten ditambahkan ke rencana");
  };

  const updateItem = (id: string, patch: Partial<PlanItem>) => {
    updateActive({
      plan: items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  };

  const removeItem = (id: string) => {
    updateActive({ plan: items.filter((item) => item.id !== id) });
    toast.success("Rencana konten dihapus");
  };

  const countByStatus = (status: PlanStatus) =>
    items.filter((item) => item.status === status).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {STATUS_OPTIONS.map((status) => (
          <Panel key={status.value}>
            <p className="text-xs text-muted-foreground">{status.label}</p>
            <p className="mt-1 font-display text-3xl">{countByStatus(status.value)}</p>
          </Panel>
        ))}
      </div>

      <Panel title="Tambah ke kalender konten">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Judul konten">
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Judul video yang akan diproduksi"
            />
          </Field>
          <Field label="Tanggal publikasi">
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
          <Field label="Format video">
            <SimpleSelect
              value={format}
              onChange={setFormat}
              options={FORMAT_OPTIONS}
              ariaLabel="Format video"
            />
          </Field>
          <Field label="Catatan produksi">
            <Textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              placeholder="mis. rekam VO, siapkan thumbnail, cek subtitle"
            />
          </Field>
        </div>
        <Button className="mt-4" variant="hero" onClick={addItem}>
          <Plus /> Tambahkan jadwal
        </Button>
      </Panel>

      <Panel
        title="Kalender & antrean konten"
        aside={<Badge variant="outline">{items.length} rencana</Badge>}
      >
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Belum ada rencana. Tambahkan konten pertama untuk mulai menyusun jadwal.
          </p>
        ) : (
          <div className="space-y-3">
            {[...items]
              .sort((a, b) => a.publishDate.localeCompare(b.publishDate))
              .map((item) => (
                <article key={item.id} className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{item.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.publishDate} · {item.format}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Hapus ${item.title}`}
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-[180px_1fr]">
                    <Field label="Status">
                      <SimpleSelect
                        value={item.status}
                        onChange={(value) => updateItem(item.id, { status: value })}
                        options={STATUS_OPTIONS}
                        ariaLabel={`Status ${item.title}`}
                      />
                    </Field>
                    <Field label="Catatan">
                      <Input
                        value={item.notes}
                        onChange={(event) => updateItem(item.id, { notes: event.target.value })}
                      />
                    </Field>
                  </div>
                </article>
              ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
