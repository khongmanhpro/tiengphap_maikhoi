"use client";

import { useProgress } from "@/lib/progress/store";

export function PronScore({ slug }: { slug: string }) {
  const p = useProgress();
  const v = p.pronunciation[slug];
  return v === undefined ? (
    <span className="text-sm font-semibold text-ink-soft">Chưa luyện</span>
  ) : (
    <span className="chip bg-card">🎯 Tốt nhất {v}%</span>
  );
}
