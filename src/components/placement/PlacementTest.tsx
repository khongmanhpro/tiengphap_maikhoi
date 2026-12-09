"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import type { Placement } from "@/lib/content/schema";
import { AudioButton } from "@/components/ui/AudioButton";
import { progress, useProgress } from "@/lib/progress/store";
import { LEVEL_LABEL } from "@/lib/utils";

type Q = Placement["questions"][number];
const ORDER = ["a1", "a2", "b1", "b2"] as const;

const START: Record<string, { href: string; text: string }> = {
  zero: { href: "/bai-hoc/a1/bang-chu-cai-phat-am", text: "Bắt đầu từ bảng chữ cái và phát âm — nền móng quan trọng nhất!" },
  a1: { href: "/lo-trinh#a1", text: "Bạn đã biết chút ít. Hãy học A1 để chắc nền tảng trước khi lên A2." },
  a2: { href: "/lo-trinh#a2", text: "Bạn vững A1 rồi. Bắt đầu A2: kể chuyện quá khứ và giao tiếp hằng ngày." },
  b1: { href: "/lo-trinh#b1", text: "Trình độ sơ cấp vững. Chuyển sang B1 để tự lập khi sống ở Pháp." },
  b2: { href: "/lo-trinh#b2", text: "Ấn tượng! Bạn sẵn sàng cho B2 và luyện đề TCF/DELF." },
};

/** Cấp độ đạt được: cấp cao nhất mà bạn đúng ≥ 60% và đã vượt các cấp dưới */
function computeLevel(questions: Q[], answers: number[]) {
  let reached: string = "zero";
  for (const lv of ORDER) {
    const qs = questions.map((q, i) => ({ q, i })).filter((x) => x.q.level === lv);
    const right = qs.filter((x) => answers[x.i] === x.q.answer).length;
    if (qs.length && right / qs.length >= 0.6) reached = lv;
    else break;
  }
  // Đề xuất học cấp kế tiếp cấp đã vượt
  const idx = ORDER.indexOf(reached as (typeof ORDER)[number]);
  const recommend = reached === "zero" ? "zero" : ORDER[Math.min(idx + 1, ORDER.length - 1)];
  return { reached, recommend };
}

const GOALS = [
  { xp: 20, label: "Nhẹ nhàng", note: "~10 phút/ngày" },
  { xp: 50, label: "Đều đặn", note: "~20 phút/ngày" },
  { xp: 100, label: "Tăng tốc", note: "~40 phút/ngày" },
];

function GoalPicker() {
  const p = useProgress();
  return (
    <div className="mx-auto mt-6 max-w-md rounded-2xl border-2 border-ink bg-paper-2 p-4 text-left">
      <p className="text-sm font-semibold">Chọn mục tiêu mỗi ngày (đổi lại được ở trang cá nhân):</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {GOALS.map((g) => (
          <button
            key={g.xp}
            type="button"
            onClick={() => progress.setDailyGoal(g.xp)}
            aria-pressed={p.dailyGoal === g.xp}
            className={`rounded-xl border-2 border-ink p-2 text-center text-sm transition ${p.dailyGoal === g.xp ? "bg-menthe text-white" : "bg-card hover:bg-bleu-soft"}`}
          >
            <span className="block font-bold">{g.label}</span>
            <span className="block">{g.xp} XP</span>
            <span className={`block text-xs ${p.dailyGoal === g.xp ? "text-white/85" : "text-ink-soft"}`}>{g.note}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function PlacementTest({ questions, firstLessons }: { questions: Q[]; firstLessons: Record<string, { href: string; title: string }> }) {
  const [phase, setPhase] = useState<"intro" | "quiz" | "result">("intro");
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);

  const choose = (opt: number) => {
    const next = [...answers, opt];
    setAnswers(next);
    if (i + 1 >= questions.length) {
      const { reached } = computeLevel(questions, next);
      const score = next.filter((a, k) => a === questions[k].answer).length;
      progress.setPlacement(reached, score);
      setPhase("result");
    } else setI(i + 1);
  };

  if (phase === "intro") {
    return (
      <div className="sticker bg-card p-6 text-center sm:p-10">
        <Compass size={48} className="mx-auto text-bleu" />
        <h1 className="font-display mt-3 text-3xl font-extrabold sm:text-4xl">Kiểm tra trình độ</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-soft">
          {questions.length} câu hỏi từ dễ (A1) đến khó (B2), khoảng 8–10 phút. Không biết thì cứ chọn « Je ne sais pas » hoặc đoán — đừng tra từ điển nhé!
        </p>
        <button type="button" onClick={() => setPhase("quiz")} className="btn btn-primary mt-7">
          Bắt đầu <ArrowRight size={18} />
        </button>
        <p className="mt-4 text-sm text-ink-soft">
          Mới hoàn toàn?{" "}
          <Link href={START.zero.href} className="font-semibold text-bleu underline">
            Vào thẳng bài đầu tiên
          </Link>
        </p>
      </div>
    );
  }

  if (phase === "result") {
    const { reached, recommend } = computeLevel(questions, answers);
    const score = answers.filter((a, k) => a === questions[k].answer).length;
    const rec = START[recommend];
    const first = recommend === "zero" ? undefined : firstLessons[recommend];
    return (
      <div className="sticker animate-pop bg-card p-6 text-center sm:p-10">
        <div className="text-sm font-bold uppercase tracking-wider text-ink-soft">Kết quả của bạn</div>
        <div className="font-display mx-auto mt-4 flex h-28 w-28 items-center justify-center rounded-full border-[3px] border-ink bg-beurre text-4xl font-extrabold shadow-[0_5px_0_0_var(--ink)]">
          {reached === "zero" ? "0" : LEVEL_LABEL[reached]}
        </div>
        <p className="mt-4 text-lg">
          Đúng <strong>{score}/{questions.length}</strong> câu
        </p>
        <p className="mx-auto mt-2 max-w-md text-ink-soft">{rec.text}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href={first?.href ?? rec.href} className="btn btn-primary">
            {first ? `Học ngay: ${first.title}` : "Học ngay"} <ArrowRight size={18} />
          </Link>
          {first && (
            <Link href={rec.href} className="btn btn-ghost">
              Xem lộ trình {LEVEL_LABEL[recommend]}
            </Link>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setAnswers([]);
              setI(0);
              setPhase("quiz");
            }}
          >
            Làm lại
          </button>
        </div>
        <GoalPicker />
        <p className="mt-6 text-xs text-ink-soft">Kết quả chỉ mang tính tham khảo, không thay thế kỳ thi chính thức.</p>
      </div>
    );
  }

  const q = questions[i];
  return (
    <div className="sticker bg-card p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <div className="h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-paper-2">
          <div className="h-full bg-bleu transition-all" style={{ width: `${(i / questions.length) * 100}%` }} />
        </div>
        <span className="text-sm font-bold text-ink-soft">
          {i + 1}/{questions.length}
        </span>
      </div>
      <div key={i} className="animate-rise mt-6">
        <span className="chip bg-paper-2">{LEVEL_LABEL[q.level]}</span>
        <h2 className="font-display mt-3 text-2xl font-extrabold leading-snug">{q.prompt}</h2>
        {q.audio && (
          <div className="mt-4">
            <AudioButton text={q.audio} size="lg" showSlow />
          </div>
        )}
        <div className="mt-5 grid gap-3">
          {q.options.map((o, k) => (
            <button key={k} type="button" className="choice" onClick={() => choose(k)}>
              {o}
            </button>
          ))}
          <button type="button" className="choice text-ink-soft" onClick={() => choose(-1)}>
            Je ne sais pas — Tôi không biết
          </button>
        </div>
      </div>
    </div>
  );
}
