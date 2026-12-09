"use client";

import { useProgress } from "@/lib/progress/store";

/** Kết quả tốt nhất của một đề: phần trắc nghiệm + số bài viết/nói đã chấm */
export function ExamBest({ slug, taskIds = [] }: { slug: string; taskIds?: string[] }) {
  const p = useProgress();
  const r = p.exams[slug];
  const graded = taskIds.filter((id) => p.productions[id]).length;
  if (!r && graded === 0) return <span className="text-sm font-semibold text-ink-soft">Chưa làm</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {r && <span className="chip bg-menthe-soft">Trắc nghiệm {r.best}/{r.total}</span>}
      {taskIds.length > 0 && graded > 0 && (
        <span className="chip bg-beurre-soft">
          Viết/nói {graded}/{taskIds.length}
        </span>
      )}
    </span>
  );
}
