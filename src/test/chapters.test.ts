import { describe, expect, it } from "vitest";
import { formatChapterTimestamp, validateChapterList } from "@/lib/chapters";

describe("YT Chapters helpers", () => {
  it("formats timestamps in MM:SS and HH:MM:SS", () => {
    expect(formatChapterTimestamp(65)).toBe("01:05");
    expect(formatChapterTimestamp(3661)).toBe("1:01:01");
  });

  it("accepts a valid list with three chapters starting at zero", () => {
    const chapters = [
      { id: "a", startSec: 0, title: "Intro" },
      { id: "b", startSec: 30, title: "Main topic" },
      { id: "c", startSec: 75, title: "Conclusion" },
    ];
    expect(validateChapterList(chapters, 120)).toEqual([]);
  });

  it("rejects fewer than three chapters and a first timestamp other than zero", () => {
    const chapters = [
      { id: "a", startSec: 5, title: "Intro" },
      { id: "b", startSec: 30, title: "Main topic" },
    ];
    expect(validateChapterList(chapters, 120)).toContain("Minimal harus ada 3 chapter.");
    expect(validateChapterList(chapters, 120)).toContain(
      "Chapter pertama harus dimulai pada 00:00.",
    );
  });

  it("rejects chapter intervals shorter than ten seconds", () => {
    const chapters = [
      { id: "a", startSec: 0, title: "Intro" },
      { id: "b", startSec: 5, title: "Part two" },
      { id: "c", startSec: 30, title: "End" },
    ];
    expect(validateChapterList(chapters, 120)).toContain(
      "Jarak antarchapter minimal 10 detik.",
    );
  });
});
