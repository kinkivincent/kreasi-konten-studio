import { NICHES } from "./niches";
import { formatChapterTimestamp } from "./chapters";
import type { Project } from "./studio-types";
import { scriptToText } from "./studio-types";

export function projectToMarkdown(p: Project): string {
  const out: string[] = [
    `# ${p.name}`,
    p.isDemo ? "> DEMO — contoh manual, bukan hasil AI." : "",
    `Niche: ${p.nicheKey === "lainnya" ? p.niche || "-" : NICHES[p.nicheKey].label}${p.nicheKey === "mukbang" && p.includeOren ? " (dengan Oren)" : ""}`,
    `Format: ${p.videoFormat} · Durasi target: ${p.targetDurationSec} dtk`,
    "",
  ];
  if (p.selectedIdea) {
    out.push(
      "## 1. Ide",
      `**${p.selectedIdea.title}**`,
      `Hook: ${p.selectedIdea.hook}`,
      `Premis: ${p.selectedIdea.premise || p.selectedIdea.angle}`,
      ...[
        ["Konflik", p.selectedIdea.conflict],
        ["Awal", p.selectedIdea.beginning],
        ["Perkembangan", p.selectedIdea.middle],
        ["Klimaks", p.selectedIdea.climax],
        ["Akhir", p.selectedIdea.end],
        ["Penyelesaian", p.selectedIdea.resolution],
        ["Konsistensi", p.selectedIdea.continuityNotes],
      ]
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`),
      "",
    );
  }
  if (p.script) out.push("## 2. Naskah", scriptToText(p.script), "");
  if (p.scenes.length) {
    out.push("## 3. Adegan");
    for (const s of p.scenes)
      out.push(
        `### Adegan ${s.number} · ${s.durationSec} dtk · ${s.shotType}`,
        `Visual: ${s.visual}`,
        ...(s.action ? [`Aksi: ${s.action}`] : []),
        ...(s.expression ? [`Ekspresi: ${s.expression}`] : []),
        ...(s.location ? [`Lokasi & suasana: ${s.location}`] : []),
        ...(s.continuity ? [`Kondisi akhir: ${s.continuity}`] : []),
        `Narasi: ${s.narration}`,
        `Mood: ${s.mood} · Transisi: ${s.transition}`,
        "",
      );
  }
  if (p.imagePrompts.length) {
    out.push("## 4. Prompt Gambar");
    for (const ip of p.imagePrompts)
      out.push(`### Adegan ${ip.sceneNumber}`, ip.prompt, `Negative: ${ip.negativePrompt}`, "");
  }
  if (p.videoPrompts.length) {
    out.push("## 5. Prompt Video");
    for (const vp of p.videoPrompts)
      out.push(
        `### Adegan ${vp.sceneNumber} · ${vp.durationSec} dtk`,
        vp.prompt,
        `Kamera: ${vp.cameraMovement} · Gerak: ${vp.subjectMotion}`,
        "",
      );
  }
  if (p.voiceOver) {
    out.push(
      "## Voice-over",
      `Arahan: ${p.voiceOver.voiceDirection}`,
      ...p.voiceOver.lines.map((l) => `- (${l.direction}) ${l.text}`),
      "",
    );
  }
  if (p.thumbnails.length) {
    out.push("## Thumbnail");
    for (const t of p.thumbnails) out.push(`- **${t.headline}** ${t.subtext} — ${t.composition}`);
    out.push("");
  }
  if (p.plan?.length) {
    out.push("## Rencana Konten");
    for (const item of p.plan) {
      out.push(
        `- ${item.publishDate} · ${item.title} · ${item.format} · ${item.status}`,
        ...(item.notes ? [`  Catatan: ${item.notes}`] : []),
      );
    }
    out.push("");
  }
  if (p.youtubePackage) {
    const pack = p.youtubePackage;
    out.push(
      "## Paket Publikasi YouTube",
      `Judul: ${pack.title}`,
      `Kategori: ${pack.category}`,
      `Bahasa: ${pack.language}`,
      `Audiens: ${pack.audience}`,
      `Visibilitas: ${pack.visibility}`,
      pack.scheduledAt ? `Jadwal: ${pack.scheduledAt}` : "Jadwal: belum ditentukan",
      "",
      pack.description,
      "",
      `Tag: ${pack.tags.join(", ")}`,
      `Hashtag: ${pack.hashtags.join(" ")}`,
      `Komentar tersemat: ${pack.pinnedComment}`,
      "",
    );
  }
  if (p.editPlan) {
    out.push(
      "## Edit Decision List",
      `Format: ${p.editPlan.exportFormat} · ${p.editPlan.frameRate} fps`,
      `Musik: ${p.editPlan.musicNote || "-"}`,
      ...p.editPlan.clips.map((clip) => {
        const scene = p.scenes.find((item) => item.number === clip.sceneNumber);
        return [
          `- Adegan ${clip.sceneNumber}: ${clip.trimStartSec}s–${clip.trimEndSec}s · transisi: ${clip.transition}`,
          scene ? `  Visual: ${scene.visual}` : "",
          clip.subtitle ? `  Subtitle: ${clip.subtitle}` : "",
          clip.audioNote ? `  Audio: ${clip.audioNote}` : "",
        ]
          .filter(Boolean)
          .join("\n");
      }),
      "",
    );
  }
  if (p.retentionAnalysis) {
    const retention = p.retentionAnalysis;
    out.push(
      "## Analisis Retensi Penonton",
      `Video: ${retention.videoTitle || p.name}`,
      `Views: ${retention.views} · Durasi: ${retention.durationSec}s · Rata-rata ditonton: ${retention.averageViewDurationSec}s (${retention.averagePercentageViewed}%)`,
      ...retention.points.map(
        (point) =>
          `- ${point.timeSec}s: ${point.retentionPercent}%${point.note ? ` — ${point.note}` : ""}`,
      ),
      "",
    );
  }
  if (p.youtubeAudit) {
    const audit = p.youtubeAudit;
    const score = audit.items.reduce((sum, item) => sum + item.score * item.weight, 0);
    const maxScore = audit.items.reduce((sum, item) => sum + 5 * item.weight, 0);
    out.push(
      "## Audit Kualitas Video",
      `Video: ${audit.videoTitle} · Tanggal audit: ${audit.auditDate}`,
      `Skor: ${maxScore ? ((score / maxScore) * 100).toFixed(1) : "0"}%`,
      ...audit.items.map(
        (item) =>
          `- [${item.score}/5] ${item.category} — ${item.title}${item.note ? `: ${item.note}` : ""}`,
      ),
      "",
    );
  }
  if (p.youtubeComments?.length) {
    out.push(
      "## Komentar YouTube",
      ...p.youtubeComments.map((item) =>
        [
          `### ${item.author || "Penonton"} · ${item.status}`,
          `Kategori: ${item.category}`,
          item.comment,
          item.replyDraft ? `Balasan: ${item.replyDraft}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      ),
      "",
    );
  }
  if (p.youtubeChapters) {
    out.push(
      "## YouTube Chapters",
      `Video: ${p.youtubeChapters.videoTitle}`,
      ...p.youtubeChapters.chapters.map(
        (chapter) => `${formatChapterTimestamp(chapter.startSec)} ${chapter.title}`,
      ),
      "",
    );
  }
  if (p.seo) {
    out.push(
      "## SEO",
      "Judul:",
      ...p.seo.titles.map((t) => `- ${t}`),
      "",
      p.seo.description,
      "",
      `Tag: ${p.seo.tags.join(", ")}`,
      `Hashtag: ${p.seo.hashtags.join(" ")}`,
      "",
    );
  }
  return out.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

export function downloadText(filename: string, content: string, type = "text/markdown") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "proyek"
  );
}
