import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CopyButton,
  DemoNotice,
  EmptyResult,
  Field,
  GenerateButton,
  GeneratingSkeleton,
  PageHeader,
  Panel,
  ProjectWorkspace,
} from "@/components/studio/workspace";
import { useAiAction } from "@/hooks/use-ai-action";
import { generateSeo } from "@/lib/ai.functions";
import { useStudio } from "@/lib/studio-store";
import { nicheOf, seoInput, scriptToText } from "@/lib/studio-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/seo")({
  head: () => ({
    meta: [
      { title: "YouTube SEO Generator — Studio Konten AI" },
      {
        name: "description",
        content:
          "Buat judul, deskripsi, tag, hashtag, dan komentar tersemat YouTube yang SEO-friendly dalam Bahasa Indonesia.",
      },
      { property: "og:title", content: "YouTube SEO Generator — Studio Konten AI" },
      { property: "og:description", content: "Paket SEO YouTube lengkap untuk video kamu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <>
      <PageHeader
        icon={TrendingUp}
        eyebrow="Langkah 07 · SEO"
        title="SEO YouTube"
        description="Judul, deskripsi, tag, dan hashtag yang dioptimalkan untuk pencarian dan rekomendasi YouTube."
      />
      <DemoNotice />
      <ProjectWorkspace render={() => <SeoWorkspace />} />
    </>
  ),
});

function SeoWorkspace() {
  const { active, updateActive, updateProject } = useStudio();
  const [title, setTitle] = useState(active?.script?.title ?? active?.selectedIdea?.title ?? "");
  const [summary, setSummary] = useState(
    active?.script
      ? scriptToText(active.script).slice(0, 3500)
      : (active?.selectedIdea?.angle ?? ""),
  );
  const [keyword, setKeyword] = useState(active?.niche ?? "");
  const { run, loading } = useAiAction(generateSeo, seoInput);
  if (!active) return null;
  const seo = active.seo;

  const generate = async () => {
    const res = await run({ niche: nicheOf(active), title, summary, keyword });
    if (res) updateProject(active.id, { seo: res });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <Panel title="Input" className="h-fit">
        <div className="space-y-4">
          <Field label="Judul / topik video">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Kata kunci utama">
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="mis. kopi indonesia"
            />
          </Field>
          <Field label="Ringkasan isi" hint="Otomatis diisi dari naskah bila ada.">
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={8}
              className="text-xs"
            />
          </Field>
          <GenerateButton loading={loading} onClick={generate}>
            {seo ? "Buat ulang SEO" : "Buat paket SEO"}
          </GenerateButton>
        </div>
      </Panel>
      <div>
        {loading ? (
          <GeneratingSkeleton />
        ) : !seo ? (
          <EmptyResult
            icon={TrendingUp}
            text="Judul, deskripsi, tag, dan hashtag akan muncul di sini."
          />
        ) : (
          <div className="space-y-4">
            <Panel title="Alternatif judul">
              <ul className="space-y-2">
                {seo.titles.map((t, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3"
                  >
                    <span className="flex-1 font-semibold">{t}</span>
                    <span
                      className={cn(
                        "font-mono text-[11px]",
                        t.length > 70 ? "text-destructive" : "text-muted-foreground",
                      )}
                    >
                      {t.length}/70
                    </span>
                    <CopyButton text={t} />
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Deskripsi" aside={<CopyButton text={seo.description} />}>
              <Textarea
                value={seo.description}
                onChange={(e) => updateActive({ seo: { ...seo, description: e.target.value } })}
                rows={9}
              />
            </Panel>
            <Panel
              title={`Tag (${seo.tags.length})`}
              aside={<CopyButton text={seo.tags.join(", ")} label="Salin tag" />}
            >
              <div className="flex flex-wrap gap-2">
                {seo.tags.map((t, i) => (
                  <Badge key={i} variant="secondary">
                    {t}
                  </Badge>
                ))}
              </div>
              <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                {seo.tags.join(", ").length}/500 karakter
              </p>
            </Panel>
            <Panel
              title="Hashtag"
              aside={<CopyButton text={seo.hashtags.join(" ")} label="Salin hashtag" />}
            >
              <div className="flex flex-wrap gap-2">
                {seo.hashtags.map((t, i) => (
                  <Badge key={i} variant="signal">
                    {t}
                  </Badge>
                ))}
              </div>
            </Panel>
            <Panel title="Komentar tersemat" aside={<CopyButton text={seo.pinnedComment} />}>
              <p className="text-sm">{seo.pinnedComment}</p>
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
