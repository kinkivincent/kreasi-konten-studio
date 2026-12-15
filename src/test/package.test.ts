import { describe, expect, it } from "vitest";
import { emptyProject, normalizeProject } from "@/lib/workflow";

describe("YT Package project data", () => {
  it("initializes a new project without a publishing package", () => {
    expect(emptyProject("p1", "Oren", "", 1).youtubePackage).toBeNull();
  });

  it("preserves a saved publishing package when normalizing a project", () => {
    const youtubePackage = {
      title: "Oren menyelamatkan anak burung",
      description: "Petualangan Oren.",
      tags: ["oren", "cat"],
      hashtags: ["#OrenTales", "#Shorts"],
      pinnedComment: "Apa bagian favoritmu?",
      category: "Film & Animation",
      language: "Indonesian",
      audience: "not-set" as const,
      visibility: "private" as const,
      scheduledAt: "",
    };
    expect(normalizeProject({ id: "p1", youtubePackage }).youtubePackage).toEqual(youtubePackage);
  });

  it("backfills null for projects saved before YT Package", () => {
    expect(normalizeProject({ id: "legacy-project" }).youtubePackage).toBeNull();
  });
});
