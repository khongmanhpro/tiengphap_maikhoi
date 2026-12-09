"use client";

import Link from "next/link";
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

/** Ô kiểm tra cuối cấp ở cuối mỗi cấp trên lộ trình */
export function LevelTestCard({ level, keys }: { level: string; keys: string[] }) {
  const p = useProgress();
  const done = keys.filter((k) => p.lessons[k]).length;
  const rec = p.levelTests?.[level];
  const L = level.toUpperCase();
  return (
    <div className="sticker-sm mt-6 flex flex-wrap items-center gap-4 bg-beurre-soft p-4 sm:ml-6">
      <span className="text-3xl" aria-hidden>
        {rec?.passed ? "🎓" : "🏁"}
      </span>
      <div className="min-w-0 flex-1">
        <div className="font-display text-lg font-extrabold">Kiểm tra cuối cấp {L}</div>
        <div className="text-sm text-ink-soft">
          {rec?.passed
            ? `Đã đạt ${rec.best}% — bạn đã có chứng nhận ${L}.`
            : rec
              ? `Điểm cao nhất ${rec.best}%. Cần 70% để nhận chứng nhận.`
              : done < keys.length
                ? `Nên học xong ${keys.length - done} bài còn lại trước khi làm.`
                : "Bạn đã học hết các bài — làm bài kiểm tra để nhận chứng nhận!"}
        </div>
      </div>
      <Link href={rec?.passed ? `/kiem-tra/${level}/chung-nhan` : `/kiem-tra/${level}`} className="btn btn-primary btn-sm">
        {rec?.passed ? "Xem chứng nhận" : "Làm bài kiểm tra"}
      </Link>
    </div>
  );
}
