/* eslint-disable prettier/prettier */
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Package, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CopyButton,
  Field,
  PageHeader,
  Panel,
  ProjectWorkspace,
  SimpleSelect,
} from "@/components/studio/workspace";
import { useStudio } from "@/lib/studio-store";
import type { YoutubePackage } from "@/lib/studio-types";
import { lintTitleThumbnail } from "@/lib/content-quality";

export const Route = createFileRoute("/package")({
  head: () => ({
    meta: [
      { title: "YT Package — Studio Konten AI" },
      {
        name: "description",
        content: "Siapkan metadata publikasi YouTube dalam satu paket.",
      },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={Package}
        eyebrow="Persiapan Publikasi"
        title="YT Package"
        description="Satukan judul, deskripsi, tag, thumbnail, dan pengaturan publikasi untuk video ini."
      />
      <ProjectWorkspace render={() => <PackageWorkspace />} />
    </>
  ),
});

const CATEGORIES = [
  "Film & Animation",
  "Food & Drink",
  "Entertainment",
  "People & Blogs",
  "Education",
  "Howto & Style",
  "Other",
] as const;

const AUDIENCES = [
  { value: "not-set", label: "Belum ditentukan" },
  { value: "made-for-kids", label: "Dibuat untuk anak-anak" },
  { value: "not-made-for-kids", label: "Tidak dibuat khusus untuk anak-anak" },
] as const;

const VISIBILITIES = [
  { value: "private", label: "Private" },
  { value: "unlisted", label: "Unlisted" },
  { value: "public", label: "Public" },
] as const;

function initialPackage(active: ReturnType<typeof useStudio>["active"]): YoutubePackage {
  const seo = active?.seo;

  return (
    active?.youtubePackage ?? {
      title: seo?.titles[0] ?? active?.script?.title ?? active?.selectedIdea?.title ?? "",
      description: seo?.description ?? "",
      tags: seo?.tags ?? [],
      hashtags: seo?.hashtags ?? [],
      pinnedComment: seo?.pinnedComment ?? "",
      category: active?.nicheKey === "mukbang" ? "Food & Drink" : "Film & Animation",
      language: "Indonesian",
      audience: "not-set",
      visibility: "private",
      scheduledAt: "",
    }
  );
}

function PackageWorkspace() {
  const { active, updateActive } = useStudio();
  const [pack, setPack] = useState<YoutubePackage>(() => initialPackage(active));

  useEffect(() => {
    setPack(initialPackage(active));
  }, [
    active?.id,
    active?.youtubePackage,
    active?.seo,
    active?.script,
    active?.selectedIdea,
    active?.nicheKey,
  ]);

  if (!active) return null;

  const update = (patch: Partial<YoutubePackage>) =>
    setPack((current) => ({ ...current, ...patch }));
  const tagsText = pack.tags.join(", ");
  const hashtagsText = pack.hashtags.join(" ");
  const thumbnailCopy = active.thumbnails[0]?.headline ?? "";
  const packageChecks = lintTitleThumbnail(pack.title, thumbnailCopy);
  const fullPackage = [
    `Title: ${pack.title}`,
    `Category: ${pack.category}`,
    `Language: ${pack.language}`,
    `Audience: ${pack.audience}`,
    `Visibility: ${pack.visibility}`,
    pack.scheduledAt ? `Scheduled: ${pack.scheduledAt}` : "",
    "",
    pack.description,
    "",
    `Tags: ${tagsText}`,
    `Hashtags: ${hashtagsText}`,
    "",
    `Pinned comment: ${pack.pinnedComment}`,
  ]
    .filter(Boolean)
    .join("\n");

  const save = () => {
    updateActive({ youtubePackage: { ...pack } });
    toast.success("Paket publikasi disimpan ke proyek");
  };

  const syncFromSeo = () => {
    if (!active.seo) {
      toast.error("Buat paket SEO terlebih dahulu");
      return;
    }

    update({
      title: active.seo.titles[0] ?? pack.title,
      description: active.seo.description,
      tags: active.seo.tags,
      hashtags: active.seo.hashtags,
      pinnedComment: active.seo.pinnedComment,
    });
    toast.success("Metadata SEO dimasukkan ke paket");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="glass" onClick={syncFromSeo} disabled={!active.seo}>
          Ambil dari SEO
        </Button>
        <Button variant="hero" onClick={save}>
          <Save /> Simpan paket
        </Button>
        <CopyButton text={fullPackage} label="Salin seluruh paket" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Panel title="Metadata video">
            <div className="space-y-4">
              <Field label={`Judul video · ${pack.title.length}/100 karakter`}>
                <Input
                  value={pack.title}
                  maxLength={100}
                  onChange={(e) => update({ title: e.target.value })}
                />
              </Field>
              <Field label="Deskripsi">
                <Textarea
                  value={pack.description}
                  onChange={(e) => update({ description: e.target.value })}
                  rows={9}
                />
              </Field>
              <Field label="Tag · pisahkan dengan koma">
                <Textarea
                  value={tagsText}
                  onChange={(e) =>
                    update({
                      tags: e.target.value
                        .split(",")
                        .map((value) => value.trim())
                        .filter(Boolean),
                    })
                  }
                  rows={3}
                />
              </Field>
              <Field label="Hashtag · pisahkan dengan spasi">
                <Input
                  value={hashtagsText}
                  onChange={(e) =>
                    update({
                      hashtags: e.target.value.split(/\s+/).filter(Boolean),
                    })
                  }
                />
              </Field>
              <Field label="Komentar tersemat">
                <Textarea
                  value={pack.pinnedComment}
                  onChange={(e) => update({ pinnedComment: e.target.value })}
                  rows={3}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Konsep thumbnail">
            {active.thumbnails.length ? (
              <div className="space-y-3">
                {active.thumbnails.map((thumb, index) => (
                  <div key={index} className="rounded-lg border border-border bg-surface p-3">
                    <p className="font-semibold">{thumb.headline}</p>
                    <p className="text-xs text-muted-foreground">
                      {thumb.subtext} · {thumb.composition}
                    </p>
                    <p className="mt-2 text-xs">{thumb.imagePrompt}</p>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">
                  Pilih dan unduh aset PNG melalui Thumbnail Creator. Konsep ini belum otomatis
                  menjadi file gambar.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada konsep thumbnail. Buat melalui Thumbnail Creator terlebih dahulu.
              </p>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Pemeriksaan judul & thumbnail">
            <p className="mb-3 text-xs text-muted-foreground">Thumbnail memakai headline konsep pertama yang tersimpan. Pemeriksaan ini bersifat editorial, bukan prediksi CTR.</p>
            <p className="mb-3 text-sm"><span className="font-medium">Teks thumbnail:</span> {thumbnailCopy || "Belum ada konsep thumbnail"}</p>
            <div className="space-y-2">
              {packageChecks.map((check) => (
                <div key={check.code} className="flex gap-2 text-sm">
                  <span aria-hidden="true">{check.severity === "error" ? "⛔" : check.severity === "warning" ? "⚠️" : "✓"}</span>
                  <span>{check.message}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Pengaturan publikasi">
            <div className="space-y-4">
              <Field label="Kategori">
                <SimpleSelect
                  value={pack.category}
                  onChange={(value) => update({ category: value })}
                  options={CATEGORIES}
                  ariaLabel="Kategori video"
                />
              </Field>
              <Field label="Bahasa video">
                <Input
                  value={pack.language}
                  onChange={(e) => update({ language: e.target.value })}
                />
              </Field>
              <Field label="Audiens">
                <SimpleSelect
                  value={pack.audience}
                  onChange={(value) => update({ audience: value })}
                  options={AUDIENCES}
                  ariaLabel="Pengaturan audiens"
                />
              </Field>
              <Field label="Visibilitas saat upload">
                <SimpleSelect
                  value={pack.visibility}
                  onChange={(value) => update({ visibility: value })}
                  options={VISIBILITIES}
                  ariaLabel="Visibilitas video"
                />
              </Field>
              <Field label="Tanggal dan waktu publikasi (opsional)">
                <Input
                  type="datetime-local"
                  value={pack.scheduledAt}
                  onChange={(e) => update({ scheduledAt: e.target.value })}
                />
              </Field>
            </div>
          </Panel>
          <Panel title="Status integrasi">
            <p className="text-sm text-muted-foreground">
              Paket ini disiapkan untuk diunggah manual ke YouTube Studio. Koneksi YouTube OAuth dan
              publikasi otomatis belum tersedia, jadi aplikasi tidak akan mengklaim video sudah
              terunggah.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
