/* eslint-disable prettier/prettier */
import { describe, expect, it } from "vitest";
import { lintTitleThumbnail, scoreHook } from "./content-quality";
describe("scoreHook", () => {
  it("returns a bounded, explainable heuristic score", () => {
    const result = scoreHook("Jangan pergi! Anak kucing ini terjebak selama 3 jam?");
    expect(result.total).toBeGreaterThanOrEqual(0);
    expect(result.total).toBeLessThanOrEqual(100);
    expect(result.dimensions.clarity).toBeGreaterThanOrEqual(0);
    expect(result.strengths.length).toBeGreaterThan(0);
  });
  it("handles empty hooks safely", () => {
    expect(scoreHook("").total).toBe(0);
  });
});
describe("lintTitleThumbnail", () => {
  it("flags repeated title and thumbnail wording", () => {
    const result = lintTitleThumbnail("Kucing Oren Menyelamatkan Anak Burung", "Kucing Oren Menyelamatkan");
    expect(result.some((item) => item.code === "duplicate-promise")).toBe(true);
  });
  it("does not require thumbnail text to be present", () => {
    expect(lintTitleThumbnail("Resep Mukbang Pedas", "").some((item) => item.code === "thumbnail-empty")).toBe(true);
  });
  it("warns about long title", () => {
    expect(lintTitleThumbnail("Judul video yang sengaja dibuat sangat panjang untuk menguji apakah sistem memberi peringatan dengan benar", "Wow").some((item) => item.code === "title-long")).toBe(true);
  });
});
