import type { Project } from "./studio-types";

export type WorkflowStepKey = "ide" | "naskah" | "adegan" | "promptGambar" | "promptVideo";

export type WorkflowStep = {
  key: WorkflowStepKey;
  label: string;
  path: "/ide" | "/naskah" | "/adegan" | "/prompt-gambar" | "/prompt-video";
  done: boolean;
};

/** Core production chain, in the order the user works: Idea → Script → Scenes → Image → Video. */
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

export function emptyProject(id: string, name: string, niche: string, now: number): Project {
  return {
    id,
    name,
    niche,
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
  };
}
