import { z } from "zod";
import { NICHE_KEYS, VIDEO_FORMATS, type NicheKey } from "./niches";

/* ---------- Output shapes (what each AI tool returns) ---------- */

export type Idea = {
  title: string;
  hook: string;
  angle: string;
  format: string;
  targetEmotion: string;
  viralScore: number;
  /** Why it attracts viewers (potensi menarik penonton). */
  reason: string;
  /** Story Director fields — absent on ideas saved before the niche update. */
  theme?: string | undefined;
  premise?: string | undefined;
  conflict?: string | undefined;
  beginning?: string | undefined;
  middle?: string | undefined;
  climax?: string | undefined;
  end?: string | undefined;
  /** How the opening conflict is resolved. */
  resolution?: string | undefined;
  /** Characters/objects/places that must stay the same. */
  continuityNotes?: string | undefined;
};

export type ScriptSegment = { label: string; timing: string; text: string; visualNote: string };
export type CreatorVoiceProfile = {
  tone: string;
  pacing: string;
  vocabulary: string;
  signaturePhrases: string;
  avoidWords: string;
  ctaStyle: string;
};

export type Script = {
  title: string;
  hook: string;
  segments: ScriptSegment[];
  cta: string;
  estimatedDurationSec: number;
};

export type Scene = {
  number: number;
  durationSec: number;
  shotType: string;
  visual: string;
  narration: string;
  mood: string;
  transition: string;
  /** Action & movement of character/objects. */
  action?: string | undefined;
  expression?: string | undefined;
  /** Location & atmosphere. */
  location?: string | undefined;
  /** State at the end of the scene (positions, objects, food) the next scene starts from. */
  continuity?: string | undefined;
};

/** Result of the AI consistency check run before results are shown. */
export type ConsistencyReview = { checked: boolean; fixes: string[] };

export type ImagePrompt = {
  sceneNumber: number;
  prompt: string;
  negativePrompt: string;
  styleNotes: string;
};

export type VideoPrompt = {
  sceneNumber: number;
  prompt: string;
  cameraMovement: string;
  subjectMotion: string;
  durationSec: number;
};

export type VoiceOverLine = {
  sceneNumber: number;
  text: string;
  direction: string;
  pauseAfterSec: number;
};
export type VoiceOver = {
  voiceDirection: string;
  estimatedDurationSec: number;
  lines: VoiceOverLine[];
};

export type ThumbnailConcept = {
  headline: string;
  subtext: string;
  composition: string;
  emotion: string;
  colorPalette: string[];
  imagePrompt: string;
};

export type Seo = {
  titles: string[];
  description: string;
  tags: string[];
  hashtags: string[];
  pinnedComment: string;
};

export type YoutubePackage = {
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  pinnedComment: string;
  category: string;
  language: string;
  audience: "not-set" | "made-for-kids" | "not-made-for-kids";
  visibility: "private" | "unlisted" | "public";
  scheduledAt: string;
};

export type EditClip = {
  sceneNumber: number;
  trimStartSec: number;
  trimEndSec: number;
  transition: string;
  subtitle: string;
  audioNote: string;
};
export type EditPlan = {
  clips: EditClip[];
  musicNote: string;
  exportFormat: "9:16" | "16:9" | "1:1";
  frameRate: "24" | "25" | "30" | "60";
};

export type YoutubeChapter = {
  id: string;
  startSec: number;
  title: string;
};
export type YoutubeChapters = {
  videoTitle: string;
  durationSec: number;
  chapters: YoutubeChapter[];
};

export type YoutubeCommentStatus = "new" | "drafted" | "replied" | "ignored";
export type YoutubeCommentItem = {
  id: string;
  author: string;
  comment: string;
  category: "question" | "positive" | "negative" | "request" | "other";
  replyDraft: string;
  status: YoutubeCommentStatus;
};

export type AuditItem = {
  criterionId: string;
  category: string;
  title: string;
  weight: number;
  score: number;
  note: string;
};
export type YoutubeAudit = {
  videoTitle: string;
  auditDate: string;
  items: AuditItem[];
};

export type RetentionPoint = {
  timeSec: number;
  retentionPercent: number;
  note: string;
};
export type RetentionAnalysis = {
  videoTitle: string;
  durationSec: number;
  views: number;
  averageViewDurationSec: number;
  averagePercentageViewed: number;
  points: RetentionPoint[];
};

export type PlanStatus = "draft" | "in-progress" | "ready" | "published";
export type PlanItem = {
  id: string;
  title: string;
  publishDate: string;
  format: string;
  status: PlanStatus;
  notes: string;
};

export type Project = {
  id: string;
  name: string;
  /** Free-text topic (main topic for "lainnya", extra focus for the two main niches). */
  niche: string;
  nicheKey: NicheKey;
  /** Mukbang only: user explicitly chose to feature Oren. */
  includeOren: boolean;
  targetDurationSec: number;
  videoFormat: string;
  isDemo: boolean;
  createdAt: number;
  updatedAt: number;
  ideas: Idea[];
  selectedIdea: Idea | null;
  script: Script | null;
  /** Per-project creator voice settings; optional for older local projects. */
  creatorVoiceProfile?: CreatorVoiceProfile;
  scenes: Scene[];
  imagePrompts: ImagePrompt[];
  videoPrompts: VideoPrompt[];
  voiceOver: VoiceOver | null;
  thumbnails: ThumbnailConcept[];
  seo: Seo | null;
  /** Optional for backward compatibility with projects saved before the planning module. */
  plan?: PlanItem[];
  /** Saved YouTube publishing metadata; does not imply direct YouTube publishing. */
  youtubePackage?: YoutubePackage | null;
  /** Editable clip decisions; does not represent a rendered video file. */
  editPlan?: EditPlan | null;
  /** Manually entered YouTube Analytics retention data; no live API connection implied. */
  retentionAnalysis?: RetentionAnalysis | null;
  /** Manual quality audit; not an official YouTube channel score. */
  youtubeAudit?: YoutubeAudit | null;
  /** Manually tracked comments and reply drafts; not a live YouTube inbox. */
  youtubeComments?: YoutubeCommentItem[];
  /** Manual chapter timestamps for long-form YouTube videos. */
  youtubeChapters?: YoutubeChapters | null;
  ideasReview?: ConsistencyReview | undefined;
  scenesReview?: ConsistencyReview | undefined;
};

/* ---------- Input schemas (validated on the server) ---------- */

const text = (max: number) => z.string().trim().max(max);

export const nicheRef = z.object({ key: z.enum(NICHE_KEYS), includeOren: z.boolean() });
export type NicheRef = z.infer<typeof nicheRef>;

export const STORY_MODES = ["mandiri", "bersambung"] as const;

export const ideasInput = z
  .object({
    niche: nicheRef,
    topic: text(200),
    theme: text(80),
    audience: text(200),
    format: z.enum(VIDEO_FORMATS),
    tone: text(80),
    count: z.number().int().min(1).max(10),
    durationSec: z.number().int().min(15).max(180),
    storyMode: z.enum(STORY_MODES),
    history: z.array(z.object({ title: text(200), premise: text(400) })).max(40),
  })
  .refine((d) => d.niche.key !== "lainnya" || d.topic.length >= 2, {
    message: "Isi niche/topik minimal 2 karakter",
    path: ["topic"],
  });

const ideaRef = z.object({
  title: text(300),
  hook: text(600),
  angle: text(1000),
  premise: text(1000),
  conflict: text(1000),
  beginning: text(1000),
  middle: text(1000),
  climax: text(1000),
  end: text(1000),
  resolution: text(1000),
  continuityNotes: text(1000),
});

export const scriptInput = z.object({
  niche: nicheRef,
  idea: ideaRef,
  durationSec: z.number().int().min(15).max(180),
  format: text(60),
  style: text(100),
  notes: text(1000),
  creatorVoiceProfile: z
    .object({
      tone: text(160),
      pacing: text(160),
      vocabulary: text(240),
      signaturePhrases: text(240),
      avoidWords: text(240),
      ctaStyle: text(160),
    })
    .optional(),
});

const sceneRef = z.object({
  number: z.number().int().min(1).max(60),
  visual: text(1500),
  narration: text(1500),
  mood: text(200),
  shotType: text(200),
  durationSec: z.number().min(0).max(120),
  action: text(800),
  expression: text(300),
  location: text(500),
  continuity: text(500),
});
export const MAX_SCENES = 40;

export const scenesInput = z.object({
  niche: nicheRef,
  title: text(300),
  scriptText: text(12000).min(20, "Naskah terlalu pendek"),
  /** 0 = let the AI decide from the target duration. */
  sceneCount: z.number().int().min(0).max(MAX_SCENES),
  targetDurationSec: z.number().int().min(10).max(180),
  visualStyle: text(150),
});

export const ASPECT_RATIOS = ["9:16", "16:9", "1:1"] as const;

export const imagePromptsInput = z.object({
  niche: nicheRef,
  title: text(300),
  scenes: z.array(sceneRef).min(1).max(MAX_SCENES),
  style: text(150),
  aspectRatio: z.enum(ASPECT_RATIOS),
  character: text(600),
});

export const videoPromptsInput = z.object({
  niche: nicheRef,
  title: text(300),
  scenes: z.array(sceneRef).min(1).max(MAX_SCENES),
  imagePrompts: z
    .array(z.object({ sceneNumber: z.number().int(), prompt: text(3000) }))
    .max(MAX_SCENES),
  targetTool: text(60),
});

export const voiceOverInput = z.object({
  niche: nicheRef,
  title: text(300),
  scriptText: text(12000).min(20, "Naskah terlalu pendek"),
  scenes: z.array(z.object({ number: z.number().int(), narration: text(1500) })).max(MAX_SCENES),
  voiceCharacter: text(150),
  tone: text(100),
});

export const thumbnailInput = z.object({
  niche: nicheRef,
  title: text(300).min(3, "Isi judul video"),
  summary: text(3000),
  style: text(150),
});

export const seoInput = z.object({
  niche: nicheRef,
  title: text(300).min(3, "Isi judul video"),
  summary: text(4000),
  keyword: text(150),
});

export type IdeasInput = z.infer<typeof ideasInput>;
export type ScriptInput = z.infer<typeof scriptInput>;
export type ScenesInput = z.infer<typeof scenesInput>;
export type ImagePromptsInput = z.infer<typeof imagePromptsInput>;
export type VideoPromptsInput = z.infer<typeof videoPromptsInput>;
export type VoiceOverInput = z.infer<typeof voiceOverInput>;
export type ThumbnailInput = z.infer<typeof thumbnailInput>;
export type SeoInput = z.infer<typeof seoInput>;

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };

/* ---------- Helpers ---------- */

export function scriptToText(script: Script): string {
  return [
    `HOOK: ${script.hook}`,
    ...script.segments.map((s) => `[${s.label} · ${s.timing}] ${s.text}`),
    `CTA: ${script.cta}`,
  ].join("\n\n");
}

export const nicheOf = (p: Pick<Project, "nicheKey" | "includeOren">): NicheRef => ({
  key: p.nicheKey,
  includeOren: p.nicheKey === "mukbang" && p.includeOren,
});

/** Scene fields sent to the server (fills defaults for scenes saved before the update). */
export const sceneForAi = (s: Scene) => ({
  number: s.number,
  visual: s.visual,
  narration: s.narration,
  mood: s.mood,
  shotType: s.shotType,
  durationSec: s.durationSec,
  action: s.action ?? "",
  expression: s.expression ?? "",
  location: s.location ?? "",
  continuity: s.continuity ?? "",
});

export const ideaForAi = (i: Idea) => ({
  title: i.title,
  hook: i.hook,
  angle: i.angle,
  premise: i.premise ?? "",
  conflict: i.conflict ?? "",
  beginning: i.beginning ?? "",
  middle: i.middle ?? "",
  climax: i.climax ?? "",
  end: i.end ?? "",
  resolution: i.resolution ?? "",
  continuityNotes: i.continuityNotes ?? "",
});
