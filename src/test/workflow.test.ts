import { describe, expect, it } from "vitest";
import { emptyProject, getNextStep, getProgressPercent, getWorkflow } from "@/lib/workflow";
import { makeDemoProject } from "@/lib/demo-project";

const base = () => emptyProject("p1", "Uji", "kuliner", 0);

describe("production workflow", () => {
  it("runs in the order Idea → Script → Scenes → Image Prompts → Video Prompts", () => {
    expect(getWorkflow(base()).map((s) => s.path)).toEqual([
      "/ide",
      "/naskah",
      "/adegan",
      "/prompt-gambar",
      "/prompt-video",
    ]);
  });

  it("does not count generated ideas as done until one idea is selected", () => {
    const p = {
      ...base(),
      ideas: [
        {
          title: "A",
          hook: "h",
          angle: "a",
          format: "f",
          targetEmotion: "e",
          viralScore: 50,
          reason: "r",
        },
      ],
    };
    expect(getNextStep(p)?.path).toBe("/ide");
    expect(getProgressPercent(p)).toBe(0);
  });

  it("points the demo project (idea, script, scenes, image & video prompts filled) to no remaining step", () => {
    const demo = makeDemoProject("d", 0);
    expect(demo.isDemo).toBe(true);
    expect(getNextStep(demo)).toBeNull();
    expect(getProgressPercent(demo)).toBe(100);
  });
});
