"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Clock, RotateCcw } from "lucide-react";
import type { LevelTest } from "@/lib/content/schema";
import { QuestionBlock } from "@/components/quiz/QuestionBlock";
import { PartIcon } from "@/components/exam/ExamRunner";
import { progress, useProgress } from "@/lib/progress/store";
import { formatClock } from "@/components/production/TaskPrompt";

const MAX_PLAYS = 2;

export function LevelTestRunner({ test }: { test: LevelTest }) {
  const p = useProgress();
  const best = p.levelTests?.[test.level];
  const [phase, setPhase] = useState<"intro" | "run" | "result">("intro");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(test.minutes * 60);
  const [result, setResult] = useState<{ right: number; pct: number; passed: boolean } | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const keys = useMemo(
    () => test.parts.flatMap((part, pi) => part.items.flatMap((it, ii) => it.questions.map((q, qi) => ({ key: `${pi}-${ii}-${qi}`, answer: q.answer })))),
    [test],
  );
  const total = keys.length;
  const answered = Object.keys(answers).length;

  const submit = () => {
    const right = keys.filter((k) => answers[k.key] === k.answer).length;
    const pct = Math.round((right / total) * 100);
    const passed = pct >= test.passPct;
    progress.recordLevelTest(test.level, pct, passed);
    setResult({ right, pct, passed });
    setPhase("result");
    topRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (phase !== "run") return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [phase]);
  // hết giờ thì tự nộp
  const submitRef = useRef(submit);
  submitRef.current = submit;
  useEffect(() => {
    if (phase === "run" && left === 0) submitRef.current();
  }, [left, phase]);

  const start = () => {
    setAnswers({});
    setPlays({});
    setLeft(test.minutes * 60);
    setResult(null);
    setPhase("run");
  };

  if (phase === "intro")
    return (
      <div className="sticker bg-card p-6 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{test.title}</h1>
        <p className="mt-2 text-ink-soft">{test.description}</p>
        <ul className="mt-5 space-y-2">
          {test.parts.map((part, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl bg-paper-2 px-4 py-2.5">
              <PartIcon kind={part.kind} />
              <span className="flex-1 font-semibold">{part.title}</span>
              <span className="text-sm text-ink-soft">{part.items.reduce((n, it) => n + it.questions.length, 0)} câu</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 flex items-center gap-2 text-sm text-ink-soft">
          <Clock size={16} /> {test.minutes} phút · {total} câu · đạt từ {test.passPct}% để nhận chứng nhận
        </p>
        {best && (
          <p className="mt-3 text-sm">
            Điểm cao nhất của bạn: <strong>{best.best}%</strong>
            {best.passed && (
              <>
                {" "}
                ·{" "}
                <Link href={`/kiem-tra/${test.level}/chung-nhan`} className="font-semibold text-bleu underline">
                  xem chứng nhận
                </Link>
              </>
            )}
          </p>
        )}
        <button type="button" className="btn btn-primary mt-6" onClick={start}>
          Bắt đầu <ArrowRight size={18} />
        </button>
      </div>
    );

  const review = phase === "result";
  return (
    <div ref={topRef} className="scroll-mt-24">
      {result ? (
        <div className={`sticker animate-pop p-6 text-center sm:p-8 ${result.passed ? "bg-menthe-soft" : "bg-card"}`}>
          <div className="text-5xl">{result.passed ? "🎓" : "💪"}</div>
          <p className="font-display mt-2 text-4xl font-extrabold">{result.pct}%</p>
          <p className="text-ink-soft">
            Đúng {result.right}/{total} câu · cần {test.passPct}% để đạt
          </p>
          <p className="mx-auto mt-3 max-w-md">
            {result.passed
              ? `Chúc mừng! Bạn đã hoàn thành cấp ${test.level.toUpperCase()}.`
              : "Chưa đạt lần này. Xem lại các câu sai bên dưới, ôn lại bài liên quan rồi thử lại nhé."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {result.passed && (
              <Link href={`/kiem-tra/${test.level}/chung-nhan`} className="btn btn-primary">
                <Award size={18} /> Nhận chứng nhận
              </Link>
            )}
            <button type="button" className="btn btn-ghost" onClick={start}>
              <RotateCcw size={16} /> Làm lại
            </button>
          </div>
        </div>
      ) : (
        <div className="sticky top-16 z-10 flex items-center justify-between rounded-2xl border-2 border-ink bg-card px-4 py-2 shadow-[0_3px_0_0_var(--ink)]">
          <span className="font-semibold">
            {answered}/{total} câu
          </span>
          <span className={`font-display text-xl font-extrabold tabular-nums ${left < 60 ? "text-rouge" : ""}`}>{formatClock(left)}</span>
        </div>
      )}

      {test.parts.map((part, pi) => (
        <section key={pi} className="mt-10">
          <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold">
            <PartIcon kind={part.kind} size={22} /> {part.title}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{part.instructions}</p>
          <ol className="mt-4 space-y-4">
            {part.items.map((it, ii) => {
              const k = `${pi}-${ii}`;
              return (
                <li key={k}>
                  <QuestionBlock
                    kind={part.kind}
                    item={it}
                    keyPrefix={k}
                    label={part.kind === "grammar" ? `Câu ${ii + 1}` : `Bài ${ii + 1}`}
                    answers={answers}
                    onAnswer={review ? undefined : (key, v) => setAnswers((a) => ({ ...a, [key]: v }))}
                    review={review}
                    plays={plays[k] ?? 0}
                    maxPlays={MAX_PLAYS}
                    onPlay={() => setPlays((x) => ({ ...x, [k]: (x[k] ?? 0) + 1 }))}
                  />
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      {!review && (
        <div className="mt-8 flex justify-end">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (answered < total && !window.confirm(`Bạn mới làm ${answered}/${total} câu. Nộp bài luôn?`)) return;
              submit();
            }}
          >
            Nộp bài
          </button>
        </div>
      )}
    </div>
  );
}
