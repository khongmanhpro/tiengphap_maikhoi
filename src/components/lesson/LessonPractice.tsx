"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers, RotateCcw, X, Zap } from "lucide-react";
import type { Exercise } from "@/lib/content/schema";
import { progress } from "@/lib/progress/store";
import { Mcq } from "@/components/exercises/Mcq";
import { Fill } from "@/components/exercises/Fill";
import { Dictation } from "@/components/exercises/Dictation";
import { Reorder } from "@/components/exercises/Reorder";
import { Match } from "@/components/exercises/Match";
import { Speak } from "@/components/exercises/Speak";

type Props = {
  lessonKey: string;
  title: string;
  exercises: Exercise[];
  vocab: { fr: string; vi: string; ipa?: string }[];
  nextHref: string | null;
  /** Nhãn nút khi bài tiếp theo thuộc cấp độ mới, ví dụ "Sang A2" */
  nextLabel?: string;
};

type Phase = "intro" | "play" | "done";

export function LessonPractice({ lessonKey, title, exercises, vocab, nextHref, nextLabel }: Props) {
  const [phase, setPhase] = useState<Phase>("intro");
  // Hàng đợi chỉ số bài tập; câu sai được đưa lại cuối hàng một lần
  const [queue, setQueue] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [firstTry, setFirstTry] = useState<Record<number, boolean>>({});
  // Câu bị bỏ qua (luyện nói khi không có micro) không tính vào điểm
  const [skipped, setSkipped] = useState<number[]>([]);
  const [summary, setSummary] = useState<{ score: number; xp: number; added: number; repeat: boolean } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // Khi sang câu mới, đưa đầu khung luyện tập vào tầm nhìn
  useEffect(() => {
    if (phase === "intro") return;
    const el = boxRef.current;
    if (el && el.getBoundingClientRect().top < 72) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [pos, phase]);

  const start = () => {
    setQueue(exercises.map((_, i) => i));
    setPos(0);
    setFirstTry({});
    setSkipped([]);
    setSummary(null);
    setPhase("play");
  };

  const handleDone = (correct: boolean, skip = false) => {
    const idx = queue[pos];
    const isFirst = !(idx in firstTry) && !skipped.includes(idx);
    const nextSkipped = skip && isFirst ? [...skipped, idx] : skipped;
    const nextFirst = isFirst && !skip ? { ...firstTry, [idx]: correct } : firstTry;
    const nextQueue = !correct && !skip && isFirst ? [...queue, idx] : queue;
    setFirstTry(nextFirst);
    setSkipped(nextSkipped);
    setQueue(nextQueue);

    if (pos + 1 >= nextQueue.length) {
      const right = Object.values(nextFirst).filter(Boolean).length;
      const counted = exercises.length - nextSkipped.length;
      const score = counted > 0 ? Math.round((right / counted) * 100) : 0;
      const fullXp = right * 10 + (score >= 80 ? 20 : 0);
      const xp = progress.completeLesson(lessonKey, score, fullXp);
      // câu sai ở lần đầu → sổ lỗi sai để làm lại sau (luyện nói không tính: phụ thuộc micro)
      progress.recordMistakes(
        lessonKey,
        Object.entries(nextFirst)
          .filter(([i, ok]) => !ok && exercises[Number(i)].type !== "speak")
          .map(([i]) => Number(i)),
      );
      const added = progress.addCards(vocab.map((v) => ({ ...v, source: lessonKey })));
      setSummary({ score, xp, added, repeat: xp < fullXp });
      setPhase("done");
    } else {
      setPos(pos + 1);
    }
  };

  if (phase === "intro") {
    return (
      <div className="sticker relative overflow-hidden bg-bleu p-6 text-white sm:p-8">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full border-[3px] border-ink bg-beurre" aria-hidden />
        <h2 className="font-display relative text-3xl font-extrabold">Luyện tập thôi! 💪</h2>
        <p className="relative mt-2 max-w-md text-white/90">
          {exercises.length} câu: trắc nghiệm, điền từ, nghe chép, sắp xếp câu, nối từ và luyện nói. Câu sai sẽ được hỏi lại ở cuối.
        </p>
        <button type="button" onClick={start} className="btn btn-beurre relative mt-6">
          Bắt đầu luyện tập <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  if (phase === "done" && summary) {
    const great = summary.score >= 80;
    return (
      <div ref={boxRef} className="sticker animate-pop scroll-mt-24 bg-card p-6 text-center sm:p-10">
        <div className="text-6xl">{great ? "🎉" : summary.score >= 50 ? "👏" : "💪"}</div>
        <h2 className="font-display mt-3 text-3xl font-extrabold">{great ? "Excellent !" : summary.score >= 50 ? "Bien joué !" : "Courage !"}</h2>
        <p className="mt-1 text-ink-soft">Bạn đã hoàn thành « {title} »</p>
        <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3">
          <div className="rounded-2xl border-2 border-ink bg-menthe-soft p-4">
            <div className="font-display text-3xl font-extrabold">{summary.score}%</div>
            <div className="text-sm text-ink-soft">trả lời đúng</div>
          </div>
          <div className="rounded-2xl border-2 border-ink bg-beurre-soft p-4">
            <div className="font-display flex items-center justify-center gap-1 text-3xl font-extrabold">
              <Zap size={24} fill="currentColor" className="text-beurre" />+{summary.xp}
            </div>
            <div className="text-sm text-ink-soft">XP</div>
          </div>
        </div>
        {summary.repeat && <p className="mt-4 text-sm text-ink-soft">Làm lại bài: chỉ nhận XP cho phần điểm cao hơn lần tốt nhất.</p>}
        {summary.added > 0 && (
          <p className="mt-5 text-sm">
            <Layers size={15} className="mr-1 inline text-bleu" />
            Đã thêm <strong>{summary.added} từ</strong> vào bộ flashcard ôn tập.
          </p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={start} className="btn btn-ghost">
            <RotateCcw size={17} /> Làm lại
          </button>
          <Link href="/on-tap" className="btn btn-beurre">
            <Layers size={17} /> Ôn flashcard
          </Link>
          {nextHref && (
            <Link href={nextHref} className="btn btn-primary">
              {nextLabel ?? "Bài tiếp theo"} <ArrowRight size={17} />
            </Link>
          )}
        </div>
      </div>
    );
  }

  const idx = queue[pos];
  const ex = exercises[idx];
  const retry = pos >= exercises.length;
  const pct = Math.round((pos / queue.length) * 100);

  return (
    <div ref={boxRef} className="sticker scroll-mt-24 bg-card p-5 sm:p-8">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setPhase("intro")} aria-label="Thoát luyện tập" className="rounded-full p-1 text-ink-soft hover:bg-paper-2 hover:text-ink">
          <X size={22} />
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-paper-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-menthe transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-sm font-bold text-ink-soft">
          {pos + 1}/{queue.length}
        </span>
      </div>
      {retry && <p className="font-hand mt-4 text-lg text-rouge">Làm lại câu bạn trả lời sai nhé!</p>}
      <div key={`${pos}-${idx}`} className="animate-rise mt-6">
        <ExerciseView exercise={ex} onDone={handleDone} />
      </div>
    </div>
  );
}

export function ExerciseView({ exercise, onDone }: { exercise: Exercise; onDone: (c: boolean, skipped?: boolean) => void }) {
  switch (exercise.type) {
    case "mcq":
      return <Mcq exercise={exercise} onDone={onDone} />;
    case "fill":
      return <Fill exercise={exercise} onDone={onDone} />;
    case "dictation":
      return <Dictation exercise={exercise} onDone={onDone} />;
    case "reorder":
      return <Reorder exercise={exercise} onDone={onDone} />;
    case "match":
      return <Match exercise={exercise} onDone={onDone} />;
    case "speak":
      return <Speak exercise={exercise} onDone={onDone} />;
  }
}
