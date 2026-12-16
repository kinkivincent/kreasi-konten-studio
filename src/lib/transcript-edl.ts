/* eslint-disable prettier/prettier */
export type TranscriptCue = { startSec: number; endSec: number; text: string };
export type TranscriptEditSuggestion = {
  type: "dead-air" | "filler" | "repeat";
  startSec: number;
  endSec: number;
  excerpt: string;
  recommendation: string;
  confidence: "high" | "medium";
};

export type TranscriptEditResult = {
  cues: TranscriptCue[];
  suggestions: TranscriptEditSuggestion[];
  durationSec: number;
};

function timestampToSeconds(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  const parts = normalized.split(":");
  if (parts.length < 2 || parts.length > 3) return null;
  const seconds = Number(parts.pop());
  const minutes = Number(parts.pop());
  const hours = parts.length ? Number(parts.pop()) : 0;
  if (![seconds, minutes, hours].every(Number.isFinite) || seconds < 0 || seconds >= 60 || minutes < 0 || minutes >= 60 || hours < 0) return null;
  return hours * 3600 + minutes * 60 + seconds;
}

function cleanCueText(value: string): string {
  return value
    .replace(/<\/?(?:v|c|i|b|u|ruby|rt)[^>]*>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\{\\an\d+\}/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseTranscriptCaptions(source: string): TranscriptEditResult {
  const text = source.replace(/^\uFEFF/, "").replace(/\r/g, "");
  const blocks = text.split(/\n\s*\n/);
  const cues: TranscriptCue[] = [];
  const timestampPattern = /((?:\d{1,2}:)?\d{2}:\d{2}[,.]\d{3})\s*-->\s*((?:\d{1,2}:)?\d{2}:\d{2}[,.]\d{3})/;

  for (const block of blocks) {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    const timeLine = lines.find((line) => timestampPattern.test(line));
    if (!timeLine) continue;
    const match = timeLine.match(timestampPattern);
    if (!match) continue;
    const startRaw = match[1];
    const endRaw = match[2];
    if (!startRaw || !endRaw) continue;
    const startSec = timestampToSeconds(startRaw);
    const endSec = timestampToSeconds(endRaw);
    const timeIndex = lines.indexOf(timeLine);
    const cueText = cleanCueText(lines.slice(timeIndex + 1).join(" "));
    if (startSec === null || endSec === null || endSec <= startSec || !cueText) continue;
    cues.push({ startSec, endSec, text: cueText });
  }

  cues.sort((a, b) => a.startSec - b.startSec);
  if (!cues.length) throw new Error("Tidak ditemukan subtitle bertimestamp. Pastikan file berformat SRT atau WebVTT.");
  const suggestions: TranscriptEditSuggestion[] = [];
  for (let index = 0; index < cues.length; index += 1) {
    const cue = cues[index];
    if (!cue) continue;
    const previous = cues[index - 1];
    if (previous) {
      const gap = cue.startSec - previous.endSec;
      if (gap >= 1.8 && gap <= 12) {
        suggestions.push({
          type: "dead-air",
          startSec: previous.endSec,
          endSec: cue.startSec,
          excerpt: "Jeda antar-subtitle",
          recommendation: "Periksa jeda ini; pangkas hanya jika memang tidak ada aksi, musik, atau efek penting.",
          confidence: "medium",
        });
      }
      const currentText = cue.text.toLocaleLowerCase("id").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      const previousText = previous.text.toLocaleLowerCase("id").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      if (currentText.length >= 8 && currentText === previousText) {
        suggestions.push({
          type: "repeat",
          startSec: cue.startSec,
          endSec: cue.endSec,
          excerpt: cue.text,
          recommendation: "Periksa apakah kalimat ini merupakan pengulangan/retake yang tidak diperlukan.",
          confidence: "high",
        });
      }
    }
    if (/\b(eee+|em+|anu|hmm+|umm+|uh+|apa namanya)\b/i.test(cue.text)) {
      suggestions.push({
        type: "filler",
        startSec: cue.startSec,
        endSec: cue.endSec,
        excerpt: cue.text,
        recommendation: "Periksa kata pengisi. Batas waktu mengikuti cue subtitle, bukan deteksi fonem yang presisi.",
        confidence: "medium",
      });
    }
  }
  return {
    cues,
    suggestions,
    durationSec: Math.ceil(Math.max(...cues.map((cue) => cue.endSec))),
  };
}

export function transcriptEdlTsv(suggestions: TranscriptEditSuggestion[]): string {
  const cell = (value: string) => value.replace(/[\t\r\n]+/g, " ");
  return [
    "TYPE\tIN_SEC\tOUT_SEC\tEXCERPT\tRECOMMENDATION\tCONFIDENCE",
    ...suggestions.map((item) =>
      [item.type, item.startSec.toFixed(3), item.endSec.toFixed(3), cell(item.excerpt), cell(item.recommendation), item.confidence].join("\t"),
    ),
  ].join("\n");
}
