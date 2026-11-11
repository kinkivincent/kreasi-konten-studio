import { z } from "zod";

/* ---------- Output shapes (what each AI tool returns) ---------- */

export type Idea = {
  title: string;
  hook: string;
  angle: string;
  format: string;
  targetEmotion: string;
  viralScore: number;
  reason: string;
};

export type ScriptSegment = { label: string; timing: string; text: string; visualNote: string };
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
};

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

export type Project = {
  id: string;
  name: string;
  niche: string;
  isDemo: boolean;
  createdAt: number;
  updatedAt: number;
  ideas: Idea[];
  selectedIdea: Idea | null;
  script: Script | null;
  scenes: Scene[];
  imagePrompts: ImagePrompt[];
  videoPrompts: VideoPrompt[];
  voiceOver: VoiceOver | null;
  thumbnails: ThumbnailConcept[];
  seo: Seo | null;
};

/* ---------- Input schemas (validated on the server) ---------- */

const text = (max: number) => z.string().trim().max(max);

export const PLATFORMS = ["YouTube Shorts", "TikTok", "Instagram Reels"] as const;

export const ideasInput = z.object({
  niche: text(200).min(2, "Isi niche/topik minimal 2 karakter"),
  audience: text(200),
  platform: z.enum(PLATFORMS),
  tone: text(80),
  count: z.number().int().min(3).max(10),
});

const ideaRef = z.object({ title: text(300), hook: text(600), angle: text(1000) });

export const scriptInput = z.object({
  idea: ideaRef,
  durationSec: z.number().int().min(15).max(180),
  style: text(100),
  notes: text(1000),
});

const sceneRef = z.object({
  number: z.number().int().min(1).max(50),
  visual: text(1500),
  narration: text(1500),
  mood: text(200),
  shotType: text(200),
  durationSec: z.number().min(0).max(120),
});

export const scenesInput = z.object({
  title: text(300),
  scriptText: text(10000).min(20, "Naskah terlalu pendek"),
  sceneCount: z.number().int().min(3).max(15),
  visualStyle: text(150),
});

export const ASPECT_RATIOS = ["9:16", "16:9", "1:1"] as const;

export const imagePromptsInput = z.object({
  title: text(300),
  scenes: z.array(sceneRef).min(1).max(20),
  style: text(150),
  aspectRatio: z.enum(ASPECT_RATIOS),
  character: text(600),
});

export const videoPromptsInput = z.object({
  title: text(300),
  scenes: z.array(sceneRef).min(1).max(20),
  imagePrompts: z.array(z.object({ sceneNumber: z.number().int(), prompt: text(3000) })).max(20),
  targetTool: text(60),
});

export const voiceOverInput = z.object({
  title: text(300),
  scriptText: text(10000).min(20, "Naskah terlalu pendek"),
  scenes: z.array(z.object({ number: z.number().int(), narration: text(1500) })).max(20),
  voiceCharacter: text(150),
  tone: text(100),
});

export const thumbnailInput = z.object({
  title: text(300).min(3, "Isi judul video"),
  summary: text(3000),
  style: text(150),
});

export const seoInput = z.object({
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
