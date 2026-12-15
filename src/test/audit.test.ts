import { describe, expect, it } from "vitest";
import { emptyProject, normalizeProject } from "@/lib/workflow";

describe("YT Audit project data", () => {
  it("initializes a new project without an audit", () => {
    expect(emptyProject("p1", "Oren", "", 1).youtubeAudit).toBeNull();
  });

  it("preserves saved audit scores and notes when normalizing a project", () => {
    const youtubeAudit = {
      videoTitle: "Oren's adventure",
      auditDate: "2026-12-15",
      items: [
        {
          criterionId: "hook",
          category: "Konten",
          title: "Hook awal langsung menarik perhatian",
          weight: 15,
          score: 4,
          note: "Opening langsung ke konflik",
        },
      ],
    };
    expect(normalizeProject({ id: "p1", youtubeAudit }).youtubeAudit).toEqual(
      youtubeAudit,
    );
  });

  it("backfills null for legacy projects without an audit", () => {
    expect(normalizeProject({ id: "legacy-project" }).youtubeAudit).toBeNull();
  });
});
