import { describe, expect, it } from "vitest";
import { emptyProject, normalizeProject } from "@/lib/workflow";

describe("YT Comment project data", () => {
  it("initializes a new project with an empty comment list", () => {
    expect(emptyProject("p1", "Oren", "", 1).youtubeComments).toEqual([]);
  });

  it("preserves comments and reply status when normalizing a project", () => {
    const youtubeComments = [
      {
        id: "comment-1",
        author: "Viewer",
        comment: "Kapan video berikutnya?",
        category: "question" as const,
        replyDraft: "Terima kasih sudah bertanya!",
        status: "drafted" as const,
      },
    ];
    expect(normalizeProject({ id: "p1", youtubeComments }).youtubeComments).toEqual(
      youtubeComments,
    );
  });

  it("backfills an empty list for legacy projects without comments", () => {
    expect(normalizeProject({ id: "legacy-project" }).youtubeComments).toEqual([]);
  });
});
