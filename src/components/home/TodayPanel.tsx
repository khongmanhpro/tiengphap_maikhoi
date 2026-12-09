"use client";

import Link from "next/link";
import { ArrowRight, Flame, Layers, Play, RotateCcw, Target } from "lucide-react";
import { dueCards, dueReverse, openMistakes, useProgress } from "@/lib/progress/store";
import type { ProgressState } from "@/lib/progress/types";
import { todayKey } from "@/lib/utils";

type CourseLesson = { key: string; level: string; title: string };

/** Bài nên học tiếp: bài chưa xong đầu tiên theo lộ trình, bắt đầu từ cấp của bài kiểm tra đầu vào (nếu có) */
export function nextLesson(p: ProgressState, course: CourseLesson[]) {
  const order = ["a1", "a2", "b1", "b2"];
  // placement.level là cấp đã vượt ("zero" nếu chưa vượt cấp nào) → bắt đầu từ cấp kế tiếp
  const from = p.placement ? Math.min(order.indexOf(p.placement.level.toLowerCase()) + 1, order.length - 1) : 0;
  const pending = course.filter((l) => !p.lessons[l.key]);
  return pending.find((l) => order.indexOf(l.level) >= from) ?? pending[0];
}

/** Bảng "Hôm nay" cho người đã từng học */
export function TodayPanel({ course }: { course: CourseLesson[] }) {
  const p = useProgress();
  const started = p.xp > 0 || Object.keys(p.lessons).length > 0;
  if (!started) return null;
  const today = p.xpByDay[todayKey()] ?? 0;
  const pct = Math.min(100, Math.round((today / p.dailyGoal) * 100));
  const due = dueCards(p).length + dueReverse(p).length;
  const mistakes = openMistakes(p).length;
  const next = nextLesson(p, course);
  const done = course.filter((l) => p.lessons[l.key]).length;

  return (
    <section className="mx-auto -mt-4 mb-10 max-w-6xl px-4">
      <div className="sticker bg-card p-5">
        {next ? (
          <Link
            href={`/bai-hoc/${next.key}`}
            className="group mb-5 flex items-center gap-4 rounded-2xl border-2 border-ink bg-bleu p-4 text-white transition hover:-translate-y-0.5"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-beurre text-ink">
              <Play size={20} fill="currentColor" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold uppercase tracking-wide text-white/80">
                Học tiếp · {next.level.toUpperCase()} · đã xong {done}/{course.length} bài
              </span>
              <span className="font-display block truncate text-xl font-extrabold sm:text-2xl">{next.title}</span>
            </span>
            <ArrowRight className="shrink-0 transition group-hover:translate-x-1" />
          </Link>
        ) : (
          <p className="mb-5 rounded-2xl border-2 border-ink bg-menthe-soft p-4 font-semibold">
            🎓 Bạn đã học hết {course.length} bài hiện có! Thử sức với <Link href="/luyen-thi" className="text-bleu underline">đề luyện thi</Link>.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                <span>Hôm nay</span>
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
              <div className="text-sm text-ink-soft">{due ? "đang chờ ôn →" : "đã ôn hết, tuyệt vời!"}</div>
            </div>
          </Link>
          <Link href="/on-tap#loi-sai" className="flex items-center gap-3 rounded-2xl p-1 hover:bg-paper-2">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-menthe-soft">
              <RotateCcw className="text-ink" />
            </span>
            <div>
              <div className="font-display text-2xl font-extrabold leading-none">{mistakes} câu</div>
              <div className="text-sm text-ink-soft">{mistakes ? "sai cần làm lại →" : "không còn lỗi sai"}</div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
