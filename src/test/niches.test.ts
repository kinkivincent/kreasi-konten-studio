import { describe, expect, it } from "vitest";
import {
  DEFAULT_DAILY_TARGET,
  DEFAULT_IDEA_COUNT,
  IDEA_COUNTS,
  MUKBANG_THEMES,
  OREN_THEMES,
  ensureOrenInPrompt,
  historyForPrompt,
  nicheContext,
  storiesToday,
} from "@/lib/niches";
import { emptyProject, normalizeProject } from "@/lib/workflow";
import { ideasInput } from "@/lib/studio-types";

const idea = (title: string) => ({
  title,
  hook: "h",
  angle: "premis " + title,
  format: "f",
  targetEmotion: "e",
  viralScore: 50,
  reason: "r",
});

describe("niches", () => {
  it("offers 1, 3, 5 or 10 ideas with 3 as the default, and a daily target of 3 per niche", () => {
    expect(IDEA_COUNTS).toEqual(["1", "3", "5", "10"]);
    expect(DEFAULT_IDEA_COUNT).toBe(3);
    expect(DEFAULT_DAILY_TARGET).toBe(3);
  });

  it("lists the eight Oren and eight Mukbang themes from the brief", () => {
    expect(OREN_THEMES).toHaveLength(8);
    expect(OREN_THEMES).toContain("Kejadian tak terduga");
    expect(MUKBANG_THEMES).toContain("ASMR eating");
    expect(MUKBANG_THEMES).toHaveLength(8);
  });

  it("puts Oren's full identity in Oren Shorts prompts", () => {
    const ctx = nicheContext("oren", false).toLowerCase();
    for (const trait of [
      "orange tabby kitten",
      "orange-and-white fur",
      "green eyes",
      "rounded face",
      "triangular ears",
      "short fluffy tail",
      "red scarf",
    ])
      expect(ctx).toContain(trait);
  });

  it("keeps Oren out of Mukbang unless the user opts in", () => {
    const off = nicheContext("mukbang", false).toLowerCase();
    expect(off).not.toContain("orange tabby");
    expect(off).toContain("jangan memasukkan karakter oren");
    expect(nicheContext("mukbang", true).toLowerCase()).toContain("orange tabby kitten");
  });

  it("adds the Oren identity to an image prompt that dropped it, and leaves complete ones alone", () => {
    const fixed = ensureOrenInPrompt("A kitten eating noodles in a kitchen");
    expect(fixed.toLowerCase()).toContain("red scarf");
    const full = fixed;
    expect(ensureOrenInPrompt(full)).toBe(full);
  });

  it("uses only same-niche, non-demo history (excluding the current project) to avoid repeats", () => {
    const oren1 = {
      ...emptyProject("a", "A", "", 1, { nicheKey: "oren" }),
      selectedIdea: idea("Oren dipecat"),
    };
    const oren2 = {
      ...emptyProject("b", "B", "", 2, { nicheKey: "oren" }),
      ideas: [idea("Oren jualan")],
    };
    const muk = {
      ...emptyProject("c", "C", "", 3, { nicheKey: "mukbang" }),
      selectedIdea: idea("Seblak level 10"),
    };
    const titles = historyForPrompt([oren1, oren2, muk], "oren", "b").map((h) => h.title);
    expect(titles).toEqual(["Oren dipecat"]);
  });

  it("counts today's stories per niche only when an idea was chosen", () => {
    const now = new Date(2026, 10, 12, 10).getTime();
    const chosen = {
      ...emptyProject("a", "A", "", now, { nicheKey: "oren" }),
      selectedIdea: idea("x"),
    };
    const empty = emptyProject("b", "B", "", now, { nicheKey: "oren" });
    const yesterday = { ...chosen, id: "c", createdAt: now - 86_400_000 };
    expect(storiesToday([chosen, empty, yesterday], "oren", now)).toBe(1);
    expect(storiesToday([chosen], "mukbang", now)).toBe(0);
  });

  it("upgrades projects saved before the niche update to the free-topic niche without losing content", () => {
    const old = {
      id: "x",
      name: "Lama",
      niche: "kuliner",
      ideas: [idea("A")],
      createdAt: 5,
    } as never;
    const p = normalizeProject(old);
    expect(p.nicheKey).toBe("lainnya");
    expect(p.ideas).toHaveLength(1);
    expect(p.targetDurationSec).toBe(60);
  });

  it("requires a topic only for the free-topic niche", () => {
    const base = {
      topic: "",
      theme: "",
      audience: "",
      format: "YouTube Shorts 9:16" as const,
      tone: "",
      count: 3,
      durationSec: 60,
      storyMode: "mandiri" as const,
      history: [],
    };
    expect(
      ideasInput.safeParse({ ...base, niche: { key: "oren", includeOren: false } }).success,
    ).toBe(true);
    expect(
      ideasInput.safeParse({ ...base, niche: { key: "lainnya", includeOren: false } }).success,
    ).toBe(false);
  });
});
