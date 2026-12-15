import type { Project } from "./studio-types";
import { DEFAULT_DURATION_SEC, DEFAULT_VIDEO_FORMAT, NICHE_KEYS, type NicheKey } from "./niches";

export type WorkflowStepKey =
  "ide" | "naskah" | "adegan" | "promptGambar" | "promptVideo" | "voiceOver" | "seo";

export type WorkflowPath =
  "/ide" | "/naskah" | "/adegan" | "/prompt-gambar" | "/prompt-video" | "/voice-over" | "/seo";

export type WorkflowStep = {
  key: WorkflowStepKey;
  label: string;
  path: WorkflowPath;
  done: boolean;
};

/**
 * Production chain, in the order the user works:
 * Idea → Script → Scenes → Image → Video → Voice-over → SEO.
 */
export function getWorkflow(project: Project | null): WorkflowStep[] {
  const p = project;
  return [
    { key: "ide", label: "Ide", path: "/ide", done: !!p?.selectedIdea },
    { key: "naskah", label: "Naskah", path: "/naskah", done: !!p?.script },
    { key: "adegan", label: "Adegan", path: "/adegan", done: (p?.scenes.length ?? 0) > 0 },
    {
      key: "promptGambar",
      label: "Prompt Gambar",
      path: "/prompt-gambar",
      done: (p?.imagePrompts.length ?? 0) > 0,
    },
    {
      key: "promptVideo",
      label: "Prompt Video",
      path: "/prompt-video",
      done: (p?.videoPrompts.length ?? 0) > 0,
    },
    { key: "voiceOver", label: "Voice-over", path: "/voice-over", done: !!p?.voiceOver },
    { key: "seo", label: "SEO", path: "/seo", done: !!p?.seo },
  ];
}

/** First step that is not finished yet; null when the whole chain is complete. */
export function getNextStep(project: Project | null): WorkflowStep | null {
  return getWorkflow(project).find((s) => !s.done) ?? null;
}

export function getProgressPercent(project: Project | null): number {
  const steps = getWorkflow(project);
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
}

export type ProjectSetup = {
  nicheKey?: NicheKey;
  includeOren?: boolean;
  targetDurationSec?: number;
  videoFormat?: string;
};

export function emptyProject(
  id: string,
  name: string,
  niche: string,
  now: number,
  setup: ProjectSetup = {},
): Project {
  const nicheKey = setup.nicheKey ?? "lainnya";
  return {
    id,
    name,
    niche,
    nicheKey,
    includeOren: nicheKey === "mukbang" && !!setup.includeOren,
    targetDurationSec: setup.targetDurationSec ?? DEFAULT_DURATION_SEC,
    videoFormat: setup.videoFormat ?? DEFAULT_VIDEO_FORMAT,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
    ideas: [],
    selectedIdea: null,
    script: null,
    scenes: [],
    imagePrompts: [],
    videoPrompts: [],
    voiceOver: null,
    thumbnails: [],
    seo: null,
    plan: [],
    youtubePackage: null,
    editPlan: null,
    retentionAnalysis: null,
    youtubeAudit: null,
    youtubeComments: [],
    youtubeChapters: null,
  };
}

/** Upgrades a project saved by an older version (no niche fields) without losing content. */
export function normalizeProject(raw: Partial<Project> & { id: string }): Project {
  const base = emptyProject(raw.id, raw.name ?? "Proyek tanpa judul", raw.niche ?? "", 0);
  const nicheKey = NICHE_KEYS.includes(raw.nicheKey as NicheKey)
    ? (raw.nicheKey as NicheKey)
    : "lainnya";
  return {
    ...base,
    ...raw,
    nicheKey,
    includeOren: nicheKey === "mukbang" && !!raw.includeOren,
    targetDurationSec: raw.targetDurationSec ?? DEFAULT_DURATION_SEC,
    videoFormat: raw.videoFormat ?? DEFAULT_VIDEO_FORMAT,
    createdAt: raw.createdAt ?? 0,
    updatedAt: raw.updatedAt ?? raw.createdAt ?? 0,
    plan: Array.isArray(raw.plan) ? raw.plan : [],
    youtubePackage: raw.youtubePackage ?? null,
    editPlan: raw.editPlan ?? null,
    retentionAnalysis: raw.retentionAnalysis ?? null,
    youtubeAudit: raw.youtubeAudit ?? null,
    youtubeComments: Array.isArray(raw.youtubeComments) ? raw.youtubeComments : [],
    youtubeChapters: raw.youtubeChapters ?? null,
  };
}
