import { describe, expect, it } from "vitest";
import { emptyProject, normalizeProject } from "@/lib/workflow";

describe("YT Edit project data", () => {
  it("initializes a new project without an edit plan", () => {
    expect(emptyProject("p1", "Oren", "", 1).editPlan).toBeNull();
  });

  it("preserves a saved edit decision list when normalizing a project", () => {
    const editPlan = {
      clips: [
        {
          sceneNumber: 1,
          trimStartSec: 0.5,
          trimEndSec: 4,
          transition: "Dissolve",
          subtitle: "Hello!",
          audioNote: "Soft chime",
        },
      ],
      musicNote: "Upbeat instrumental",
      exportFormat: "9:16" as const,
      frameRate: "30" as const,
    };
    expect(normalizeProject({ id: "p1", editPlan }).editPlan).toEqual(editPlan);
  });

  it("backfills null for legacy projects without an edit plan", () => {
    expect(normalizeProject({ id: "legacy-project" }).editPlan).toBeNull();
  });
});
