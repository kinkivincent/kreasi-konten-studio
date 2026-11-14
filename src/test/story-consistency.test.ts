import { describe, expect, it } from "vitest";
import {
  fitScenesToDuration,
  ideaGaps,
  nicheConsistencyRules,
  sceneTimeline,
} from "@/lib/story-consistency";

const scenes = (...d: number[]) => d.map((durationSec, i) => ({ number: i + 7, durationSec }));
const sum = (s: { durationSec: number }[]) => s.reduce((a, x) => a + x.durationSec, 0);

describe("story consistency", () => {
  it("makes scene durations add up exactly to the chosen video length", () => {
    expect(sum(fitScenesToDuration(scenes(5, 5, 5, 5), 60))).toBe(60);
    expect(sum(fitScenesToDuration(scenes(3, 7, 4.5, 9, 2, 6, 8), 90))).toBe(90);
    expect(sum(fitScenesToDuration(scenes(20, 30, 25), 45))).toBe(45);
  });

  it("renumbers scenes 1..n and gives each scene at least 1 second", () => {
    const out = fitScenesToDuration(scenes(0, 10, 10, 10), 30);
    expect(out.map((s) => s.number)).toEqual([1, 2, 3, 4]);
    expect(Math.min(...out.map((s) => s.durationSec))).toBeGreaterThanOrEqual(1);
    expect(sum(out)).toBe(30);
  });

  it("lays scenes on one timeline with no gap or overlap", () => {
    const t = sceneTimeline(fitScenesToDuration(scenes(4, 6, 5), 60));
    expect(t[0]?.start).toBe(0);
    for (let i = 1; i < t.length; i++) expect(t[i]?.start).toBe(t[i - 1]?.end);
    expect(t.at(-1)?.end).toBe(60);
  });

  it("flags ideas whose conflict is never resolved", () => {
    expect(
      ideaGaps({ conflict: "dipecat", beginning: "a", middle: "b", end: "c", resolution: "" }),
    ).toEqual(["penyelesaian konflik"]);
    expect(
      ideaGaps({ conflict: "x", beginning: "a", middle: "b", end: "c", resolution: "d" }),
    ).toEqual([]);
  });

  it("applies niche-specific continuity rules", () => {
    expect(nicheConsistencyRules("oren", false)).toContain("syal merah");
    const muk = nicheConsistencyRules("mukbang", false);
    expect(muk).toContain("peralatan makan");
    expect(muk).not.toContain("Oren");
    expect(nicheConsistencyRules("lainnya", false)).toContain("tema");
  });
});
