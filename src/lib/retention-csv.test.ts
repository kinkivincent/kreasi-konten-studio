/* eslint-disable prettier/prettier */
import { describe, expect, it } from "vitest";
import { parseRetentionCsv } from "./retention-csv";

describe("parseRetentionCsv", () => {
  it("reads YouTube-style timecodes and absolute retention", () => {
    const result = parseRetentionCsv(
      "Elapsed video time,Absolute audience retention\n0:00,100%\n0:15,82.5%\n1:00,54%",
    );
    expect(result.points).toEqual([
      { timeSec: 0, retentionPercent: 100, note: "" },
      { timeSec: 15, retentionPercent: 82.5, note: "" },
      { timeSec: 60, retentionPercent: 54, note: "" },
    ]);
    expect(result.durationSec).toBe(60);
  });

  it("supports quoted cells and semicolon-delimited exports", () => {
    const result = parseRetentionCsv(
      'Elapsed video time;Absolute audience retention;Note\n"0:00";"100,0%";"start; intro"\n"0:10";"75,5%";"drop"',
    );
    expect(result.points[1].retentionPercent).toBe(75.5);
  });

  it("rejects relative retention instead of treating it as absolute", () => {
    expect(() =>
      parseRetentionCsv("Elapsed video time,Relative audience retention\n0:00,120\n0:10,90"),
    ).toThrow(/Absolute audience retention/);
  });

  it("rejects ambiguous generic retention headers", () => {
    expect(() =>
      parseRetentionCsv("time,retention\n0:00,100\n0:10,80"),
    ).toThrow(/header persis/);
  });

  it("rejects malformed minute and second fields", () => {
    expect(() =>
      parseRetentionCsv(
        "Elapsed video time,Absolute audience retention\n0:75,100\n1:60:00,80",
      ),
    ).toThrow(/Tidak cukup baris valid/);
  });

  it("skips numeric timestamps that overflow to Infinity", () => {
    const result = parseRetentionCsv(
      "Elapsed video time,Absolute audience retention\\n0,100\\n9".replace(/\\\\n/g, "\\n") + "e999,95\\n10,80",
    );
    expect(result.points).toHaveLength(2);
    expect(result.durationSec).toBe(10);
  });

  it("skips invalid rows and deduplicates timestamps", () => {
    const result = parseRetentionCsv(
      "Elapsed video time,Absolute audience retention\n0:00,100\n0:10,80\n0:10,75\ninvalid,50\n0:20,60",
    );
    expect(result.points).toHaveLength(3);
    expect(result.points[1].retentionPercent).toBe(75);
  });
});
