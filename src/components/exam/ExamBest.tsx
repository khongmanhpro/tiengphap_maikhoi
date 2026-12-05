"use client";

import { useProgress } from "@/lib/progress/store";

export function ExamBest({ slug }: { slug: string }) {
  const r = useProgress().exams[slug];
  return r ? <span className="chip bg-menthe-soft">Tốt nhất {r.best}/{r.total}</span> : <span className="text-sm font-semibold text-ink-soft">Chưa làm</span>;
}
