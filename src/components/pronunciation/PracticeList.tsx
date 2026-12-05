"use client";

import { useState } from "react";
import { AudioButton } from "@/components/ui/AudioButton";
import { SpeechPractice } from "@/components/exercises/Speak";
import { progress } from "@/lib/progress/store";

export function PracticeList({ slug, items }: { slug: string; items: { fr: string; vi: string }[] }) {
  const [scores, setScores] = useState<Record<number, number>>({});
  const done = Object.keys(scores).length;
  const avg = done ? Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / done) : 0;

  const onScored = (i: number, acc: number) => {
    const next = { ...scores, [i]: Math.max(scores[i] ?? 0, acc) };
    const vals = Object.values(next);
    setScores(next);
    progress.recordPronunciation(slug, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
  };

  return (
    <div>
      <ol className="space-y-5">
        {items.map((it, i) => (
          <li key={it.fr} className="sticker-sm bg-card p-5">
            <div className="flex items-start gap-3">
              <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-paper-2 text-sm font-extrabold">{i + 1}</span>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xl font-bold">{it.fr}</span>
                  <AudioButton text={it.fr} size="sm" showSlow />
                </div>
                <div className="text-ink-soft">{it.vi}</div>
                <div className="mt-4">
                  <SpeechPractice text={it.fr} onScored={(a) => onScored(i, a)} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {done > 0 && (
        <div className="sticker mt-6 bg-beurre-soft p-4 text-center font-semibold">
          Đã luyện {done}/{items.length} câu · độ chính xác trung bình <span className="font-display text-xl font-extrabold">{avg}%</span>
        </div>
      )}
    </div>
  );
}
