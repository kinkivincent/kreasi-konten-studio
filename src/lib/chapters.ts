import type { YoutubeChapter } from "./studio-types";

export function formatChapterTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainingSeconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

export function validateChapterList(chapters: YoutubeChapter[], durationSec: number): string[] {
  const sorted = [...chapters].sort((a, b) => a.startSec - b.startSec);
  const errors: string[] = [];
  if (sorted.length < 3) errors.push("Minimal harus ada 3 chapter.");
  const first = sorted[0];
  if (first && first.startSec !== 0) {
    errors.push("Chapter pertama harus dimulai pada 00:00.");
  }
  if (sorted.some((chapter) => !chapter.title.trim())) {
    errors.push("Semua chapter harus memiliki judul.");
  }
  if (sorted.some((chapter) => chapter.startSec < 0 || chapter.startSec >= durationSec)) {
    errors.push("Waktu chapter harus berada di dalam durasi video.");
  }
  for (let index = 1; index < sorted.length; index += 1) {
    const current = sorted[index];
    const previous = sorted[index - 1];
    if (!current || !previous) continue;
    const gap = current.startSec - previous.startSec;
    if (gap < 10) {
      errors.push("Jarak antarchapter minimal 10 detik.");
      break;
    }
  }
  return errors;
}
