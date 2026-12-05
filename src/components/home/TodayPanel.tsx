"use client";

import Link from "next/link";
import { Flame, Layers, Target } from "lucide-react";
import { dueCards, useProgress } from "@/lib/progress/store";
import { todayKey } from "@/lib/utils";

/** Bảng "Hôm nay" cho người đã từng học */
export function TodayPanel() {
  const p = useProgress();
  const started = p.xp > 0 || Object.keys(p.lessons).length > 0;
  if (!started) return null;
  const today = p.xpByDay[todayKey()] ?? 0;
  const pct = Math.min(100, Math.round((today / p.dailyGoal) * 100));
  const due = dueCards(p).length;

  return (
    <section className="mx-auto -mt-4 mb-10 max-w-6xl px-4">
      <div className="sticker grid gap-4 bg-card p-5 sm:grid-cols-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-rouge-soft">
            <Flame className="text-rouge" fill="currentColor" />
          </span>
          <div>
            <div className="font-display text-2xl font-extrabold leading-none">{p.streak.current} ngày</div>
            <div className="text-sm text-ink-soft">chuỗi học liên tiếp</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-beurre-soft">
            <Target className="text-ink" />
          </span>
          <div className="flex-1">
            <div className="flex justify-between text-sm font-semibold">
              <span>Mục tiêu hôm nay</span>
              <span>
                {today}/{p.dailyGoal} XP
              </span>
            </div>
            <div className="mt-1.5 h-3.5 overflow-hidden rounded-full border-2 border-ink bg-paper-2">
              <div className="h-full bg-menthe transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
        <Link href="/on-tap" className="flex items-center gap-3 rounded-2xl p-1 hover:bg-paper-2">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-bleu-soft">
            <Layers className="text-bleu" />
          </span>
          <div>
            <div className="font-display text-2xl font-extrabold leading-none">{due} thẻ</div>
            <div className="text-sm text-ink-soft">{due ? "đang chờ ôn — ôn ngay →" : "đã ôn hết, tuyệt vời!"}</div>
          </div>
        </Link>
      </div>
    </section>
  );
}
