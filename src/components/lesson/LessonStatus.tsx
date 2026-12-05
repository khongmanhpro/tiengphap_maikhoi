"use client";

import { Check } from "lucide-react";
import { useProgress } from "@/lib/progress/store";

/** Dấu tick / điểm cao nhất cho bài đã học (đọc từ tiến độ trên máy) */
export function LessonStatus({ lessonKey }: { lessonKey: string }) {
  const p = useProgress();
  const r = p.lessons[lessonKey];
  if (!r) return null;
  return (
    <span className="chip bg-menthe-soft text-ink" title={`Điểm cao nhất ${r.best}%`}>
      <Check size={13} strokeWidth={3} className="text-menthe" /> {r.best}%
    </span>
  );
}

export function LevelProgress({ level, keys }: { level: string; keys: string[] }) {
  const p = useProgress();
  const done = keys.filter((k) => p.lessons[k]).length;
  const pct = keys.length ? Math.round((done / keys.length) * 100) : 0;
  return (
    <div className="flex items-center gap-3" aria-label={`Tiến độ ${level}`}>
      <div className="h-3 w-32 overflow-hidden rounded-full border-2 border-ink bg-paper-2">
        <div className="h-full bg-menthe" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm font-semibold text-ink-soft">
        {done}/{keys.length} bài
      </span>
    </div>
  );
}
