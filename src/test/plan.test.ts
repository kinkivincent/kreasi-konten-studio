import { describe, expect, it } from "vitest";
import { emptyProject, normalizeProject } from "@/lib/workflow";

describe("YT Plan project data", () => {
  it("initializes a new project with an empty plan", () => {
    expect(emptyProject("p1", "Oren", "", 1).plan).toEqual([]);
  });

  it("preserves plan entries when normalizing a saved project", () => {
    const item = {
      id: "plan-1",
      title: "Oren membantu anak burung",
      publishDate: "2026-12-20",
      format: "YouTube Shorts 9:16",
      status: "ready" as const,
      notes: "Siapkan thumbnail",
    };
    expect(normalizeProject({ id: "p1", plan: [item] }).plan).toEqual([item]);
  });

  it("backfills an empty plan for projects saved before the planning module", () => {
    expect(normalizeProject({ id: "legacy-project" }).plan).toEqual([]);
  });
});
