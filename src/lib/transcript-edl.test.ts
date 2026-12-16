/* eslint-disable prettier/prettier */
import { describe, expect, it } from "vitest";
import { parseTranscriptCaptions, transcriptEdlTsv } from "./transcript-edl";

describe("parseTranscriptCaptions", () => {
  it("parses SRT timestamps and flags pauses, fillers and repeated cues", () => {
    const result = parseTranscriptCaptions(
      "1\n00:00:00,000 --> 00:00:02,000\nHalo semuanya.\n\n2\n00:00:04,500 --> 00:00:06,000\nEee, ini contoh.\n\n3\n00:00:06,000 --> 00:00:07,500\nEee, ini contoh.",
    );
    expect(result.cues).toHaveLength(3);
    expect(result.suggestions.map((item) => item.type)).toEqual(["dead-air", "filler", "repeat", "filler"]);
    expect(result.durationSec).toBe(8);
  });

  it("parses WebVTT and strips cue markup", () => {
    const result = parseTranscriptCaptions(
      "WEBVTT\n\n00:00:01.000 --> 00:00:03.000\n<v Speaker>Halo <b>dunia</b>!</v>",
    );
    expect(result.cues[0]?.text).toBe("Halo dunia!");
  });

  it("rejects files without valid timed captions", () => {
    expect(() => parseTranscriptCaptions("Ini hanya teks biasa.")).toThrow(/SRT atau WebVTT/);
  });

  it("exports a copy-ready tab-separated edit decision list", () => {
    const result = parseTranscriptCaptions("1\n00:00:00,000 --> 00:00:02,000\nHalo.\n\n2\n00:00:04,000 --> 00:00:05,000\nDunia.");
    expect(transcriptEdlTsv(result.suggestions)).toContain("TYPE\tIN_SEC\tOUT_SEC");
  });
});
