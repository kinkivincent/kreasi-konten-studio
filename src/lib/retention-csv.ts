/* eslint-disable prettier/prettier */
import type { RetentionPoint } from "./studio-types";

export type RetentionCsvResult = {
  points: RetentionPoint[];
  durationSec: number;
  importedRows: number;
};

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line.charAt(i);
    if (char === '"') {
      if (quoted && line.charAt(i + 1) === '"') {
        cell += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

function detectDelimiter(line: string): string {
  const candidates = [",", ";", "\t"];
  return candidates
    .map((delimiter) => ({ delimiter, count: splitCsvLine(line, delimiter).length }))
    .sort((a, b) => b.count - a.count)[0]?.delimiter ?? ",";
}

function parseTime(value: string): number | null {
  const clean = value.trim();
  if (!clean) return null;
  if (/^\d+(?:\.\d+)?$/.test(clean)) {
    const seconds = Number(clean);
    return Number.isFinite(seconds) ? seconds : null;
  }
  const parts = clean.split(":").map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((part) => !Number.isFinite(part))) return null;
  const seconds = parts.at(-1);
  const minutes = parts.length >= 2 ? parts.at(-2) : undefined;
  const hours = parts.length === 3 ? parts[0] : 0;
  if (seconds === undefined || minutes === undefined) return null;
  if (seconds < 0 || seconds >= 60 || minutes < 0 || (parts.length === 3 && minutes >= 60)) return null;
  if (hours === undefined || hours < 0) return null;
  return parts.length === 3 ? hours * 3600 + minutes * 60 + seconds : minutes * 60 + seconds;
}

function parsePercent(value: string): number | null {
  const normalized = value.trim().replace("%", "").replace(",", ".");
  if (!normalized) return null;
  const number = Number(normalized);
  if (!Number.isFinite(number) || number < 0 || number > 100) return null;
  return number;
}

const normalizeHeader = (value: string) =>
  value.toLocaleLowerCase("en").replace(/[\s_-]+/g, " ").trim();

export function parseRetentionCsv(csv: string): RetentionCsvResult {
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error("CSV harus memiliki header dan minimal satu baris data.");

  const delimiter = detectDelimiter(lines[0] ?? "");
  const headers = splitCsvLine(lines[0] ?? "", delimiter).map(normalizeHeader);
  const timeIndex = headers.findIndex((header) =>
    ["elapsed video time", "video time", "time", "timestamp", "elapsed time"].includes(header),
  );
  const retentionIndex = headers.findIndex(
    (header) => header === "absolute audience retention",
  );
  if (timeIndex < 0 || retentionIndex < 0) {
    throw new Error(
      "Kolom waktu dan header persis 'Absolute audience retention' wajib tersedia. Kolom 'Relative audience retention' atau 'retention' generik tidak dapat dipastikan sebagai retensi absolut.",
    );
  }

  const points: RetentionPoint[] = [];
  for (const line of lines.slice(1)) {
    const cells = splitCsvLine(line, delimiter);
    const timeSec = parseTime(cells[timeIndex] ?? "");
    const retentionPercent = parsePercent(cells[retentionIndex] ?? "");
    if (timeSec === null || retentionPercent === null) continue;
    points.push({ timeSec, retentionPercent, note: "" });
  }

  const deduplicated = [...new Map(points.map((point) => [point.timeSec, point])).values()]
    .sort((a, b) => a.timeSec - b.timeSec);
  if (deduplicated.length < 2) {
    throw new Error("Tidak cukup baris valid. Pastikan CSV berisi setidaknya dua titik waktu dan retensi.");
  }
  return {
    points: deduplicated,
    durationSec: Math.max(1, Math.ceil((deduplicated.at(-1)?.timeSec ?? 0))),
    importedRows: deduplicated.length,
  };
}
