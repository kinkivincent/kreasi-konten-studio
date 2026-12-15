import { describe, expect, it } from "vitest";
import { emptyProject, normalizeProject } from "@/lib/workflow";

describe("YT Retention project data", () => {
  it("initializes a new project without retention analysis", () => {
    expect(emptyProject("p1", "Oren", "", 1).retentionAnalysis).toBeNull();
  });

  it("preserves manually entered retention metrics and curve points", () => {
    const retentionAnalysis = {
      videoTitle: "Oren's adventure",
      durationSec: 60,
      views: 1200,
      averageViewDurationSec: 38,
      averagePercentageViewed: 63.3,
      points: [
        { timeSec: 0, retentionPercent: 100, note: "Opening" },
        { timeSec: 30, retentionPercent: 62, note: "First reveal" },
      ],
    };
    expect(
      normalizeProject({ id: "p1", retentionAnalysis }).retentionAnalysis,
    ).toEqual(retentionAnalysis);
  });

  it("backfills null for legacy projects without retention analysis", () => {
    expect(normalizeProject({ id: "legacy-project" }).retentionAnalysis).toBeNull();
  });
});
