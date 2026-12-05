"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Headphones, BookOpen, PenLine, MessageCircle } from "lucide-react";
import type { Exam } from "@/lib/content/schema";
import { playFrench, stopAudio } from "@/lib/audio/player";
import { progress } from "@/lib/progress/store";
import { cn } from "@/lib/utils";

const MAX_PLAYS = 2;

type Flat = { part: number; item: number; q: number; key: string };

export function ExamRunner({ exam }: { exam: Exam }) {
  const flat = useMemo<Flat[]>(
    () => exam.parts.flatMap((p, pi) => p.items.flatMap((it, ii) => it.questions.map((_, qi) => ({ part: pi, item: ii, q: qi, key: `${pi}-${ii}-${qi}` })))),
    [exam],
  );
  const [phase, setPhase] = useState<"intro" | "run" | "result">("intro");
  const [part, setPart] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(exam.minutes * 60);

  useEffect(() => {
    if (phase !== "run") return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const total = flat.length;
  const score = flat.filter((f) => answers[f.key] === exam.parts[f.part].items[f.item].questions[f.q].answer).length;

  const submit = () => {
    stopAudio();
    progress.recordExam(exam.slug, score, total);
    setPhase("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (phase === "run" && left <= 0) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, phase]);

  if (phase === "intro") {
    return (
      <div className="sticker bg-card p-6 sm:p-8">
        <span className={`chip ${exam.exam === "tcf" ? "bg-bleu text-white" : "bg-rouge text-white"}`}>
          {exam.exam.toUpperCase()} · {exam.level}
        </span>
        <h1 className="font-display mt-3 text-3xl font-extrabold sm:text-4xl">{exam.title}</h1>
        <p className="mt-2 text-ink-soft">{exam.description}</p>
        <ul className="mt-5 space-y-2">
          {exam.parts.map((p, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl bg-paper-2 px-4 py-2.5">
              {p.kind === "listening" ? <Headphones size={18} /> : <BookOpen size={18} />}
              <span className="flex-1 font-semibold">{p.title}</span>
              <span className="text-sm text-ink-soft">{p.items.reduce((n, it) => n + it.questions.length, 0)} câu</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-2xl border-2 border-dashed border-ink/30 p-4 text-sm text-ink-soft">
          ⏱ Thời gian: <strong className="text-ink">{exam.minutes} phút</strong>, hết giờ tự nộp bài. Mỗi đoạn nghe được phát tối đa {MAX_PLAYS} lần (thi thật thường chỉ nghe 1 lần). Hãy làm ở nơi yên tĩnh, có tai nghe.
        </div>
        <button type="button" onClick={() => setPhase("run")} className="btn btn-primary mt-6">
          Bắt đầu làm bài
        </button>
      </div>
    );
  }

  if (phase === "result") {
    const pct = Math.round((score / total) * 100);
    return (
      <div>
        <div className="sticker animate-pop bg-card p-6 text-center sm:p-8">
          <div className="text-sm font-bold uppercase tracking-wider text-ink-soft">Kết quả</div>
          <div className="font-display mt-2 text-6xl font-extrabold">
            {score}
            <span className="text-3xl text-ink-soft">/{total}</span>
          </div>
          <div className="mt-1 text-lg font-semibold">{pct}% câu đúng</div>
          <p className="mx-auto mt-3 max-w-md text-sm text-ink-soft">{verdict(pct)}</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {exam.parts.map((p, pi) => {
              const fs = flat.filter((f) => f.part === pi);
              const ok = fs.filter((f) => answers[f.key] === p.items[f.item].questions[f.q].answer).length;
              return (
                <div key={pi} className="rounded-xl border-2 border-ink bg-paper-2 p-3 text-sm">
                  <div className="font-semibold">{p.title}</div>
                  <div className="font-display text-2xl font-extrabold">
                    {ok}/{fs.length}
                  </div>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className="btn btn-ghost mt-6"
            onClick={() => {
              setAnswers({});
              setPlays({});
              setLeft(exam.minutes * 60);
              setPart(0);
              setPhase("intro");
            }}
          >
            Làm lại đề
          </button>
        </div>

        <h2 className="font-display mt-10 text-2xl font-extrabold">Xem lại đáp án</h2>
        {exam.parts.map((p, pi) => (
          <PartView key={pi} part={p} pi={pi} answers={answers} review />
        ))}

        {exam.productionPrompts && exam.productionPrompts.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-2xl font-extrabold">Luyện viết & nói (tự luyện)</h2>
            <p className="mt-1 text-sm text-ink-soft">Phần này không chấm tự động. Hãy viết/nói theo đề, bấm giờ như thi thật, rồi nhờ giáo viên hoặc bạn bè góp ý.</p>
            <ul className="mt-4 space-y-4">
              {exam.productionPrompts.map((pp, i) => (
                <li key={i} className="sticker-sm bg-card p-5">
                  <div className="flex items-center gap-2 font-bold">
                    {pp.kind === "writing" ? <PenLine size={18} /> : <MessageCircle size={18} />}
                    {pp.kind === "writing" ? "Production écrite" : "Production orale"}
                  </div>
                  <p className="mt-2 whitespace-pre-line italic">{pp.prompt}</p>
                  {pp.tips && (
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-soft">
                      {pp.tips.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }

  const p = exam.parts[part];
  const answered = Object.keys(answers).length;
  const mm = Math.max(0, Math.floor(left / 60));
  const ss = Math.max(0, left % 60);

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-4 border-b-2 border-ink bg-paper/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1.5 overflow-x-auto">
            {exam.parts.map((pp, i) => (
              <button key={i} type="button" onClick={() => setPart(i)} className={cn("chip shrink-0", i === part ? "bg-ink text-paper" : "bg-card")}>
                {pp.kind === "listening" ? <Headphones size={13} /> : <BookOpen size={13} />} Phần {i + 1}
              </button>
            ))}
          </div>
          <div className={cn("chip shrink-0 font-mono text-sm", left < 120 ? "bg-rouge text-white" : "bg-beurre")}>
            <Clock size={14} /> {mm}:{String(ss).padStart(2, "0")}
          </div>
        </div>
      </div>

      <PartView
        part={p}
        pi={part}
        answers={answers}
        onAnswer={(k, v) => setAnswers((a) => ({ ...a, [k]: v }))}
        plays={plays}
        onPlay={(k) => setPlays((pl) => ({ ...pl, [k]: (pl[k] ?? 0) + 1 }))}
      />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold text-ink-soft">
          Đã trả lời {answered}/{total}
        </span>
        <div className="flex gap-3">
          {part > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setPart(part - 1)}>
              ← Phần trước
            </button>
          )}
          {part < exam.parts.length - 1 ? (
            <button type="button" className="btn btn-primary" onClick={() => { setPart(part + 1); window.scrollTo({ top: 0 }); }}>
              Phần tiếp →
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-rouge"
              onClick={() => {
                if (answered < total && !window.confirm(`Bạn còn ${total - answered} câu chưa trả lời. Nộp bài?`)) return;
                submit();
              }}
            >
              Nộp bài
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function verdict(pct: number) {
  if (pct >= 85) return "Rất tốt! Bạn đang ở mức cao của đề này. Hãy thử đề khó hơn và luyện thêm phần viết/nói.";
  if (pct >= 65) return "Khá! Xem lại các câu sai và phần giải thích để lấp lỗ hổng.";
  if (pct >= 45) return "Trung bình. Hãy ôn lại từ vựng và ngữ pháp của cấp độ tương ứng trong lộ trình.";
  return "Đề này còn hơi sức. Hãy học tiếp lộ trình rồi quay lại sau nhé — mỗi lần làm lại là một lần tiến bộ!";
}

type PartViewProps = {
  part: Exam["parts"][number];
  pi: number;
  answers: Record<string, number>;
  onAnswer?: (key: string, v: number) => void;
  plays?: Record<string, number>;
  onPlay?: (key: string) => void;
  review?: boolean;
};

function PartView({ part, pi, answers, onAnswer, plays = {}, onPlay, review }: PartViewProps) {
  return (
    <section className="mt-6">
      <h2 className="font-display text-xl font-extrabold">
        Phần {pi + 1}: {part.title}
      </h2>
      {!review && <p className="mt-1 text-sm text-ink-soft">{part.instructions}</p>}
      <ol className="mt-4 space-y-6">
        {part.items.map((it, ii) => {
          const k = `${pi}-${ii}`;
          const used = plays[k] ?? 0;
          return (
            <li key={ii} className="sticker-sm bg-card p-5">
              <div className="text-xs font-bold uppercase tracking-wide text-ink-soft">Bài {ii + 1}</div>
              {part.kind === "listening" ? (
                <div className="mt-2">
                  {!review ? (
                    <button
                      type="button"
                      disabled={used >= MAX_PLAYS}
                      onClick={() => {
                        onPlay?.(k);
                        playFrench(it.stimulus);
                      }}
                      className="btn btn-primary btn-sm"
                    >
                      <Headphones size={16} /> {used >= MAX_PLAYS ? "Đã hết lượt nghe" : `Nghe (${MAX_PLAYS - used} lượt)`}
                    </button>
                  ) : (
                    <details className="rounded-xl bg-paper-2 p-3 text-sm">
                      <summary className="cursor-pointer font-semibold">Xem transcript</summary>
                      <p className="mt-2 whitespace-pre-line italic">{it.stimulus}</p>
                      <button type="button" onClick={() => playFrench(it.stimulus)} className="mt-2 text-bleu underline">
                        Nghe lại
                      </button>
                    </details>
                  )}
                </div>
              ) : (
                <div className="mt-2 whitespace-pre-line rounded-xl border-2 border-ink/20 bg-beurre-soft/60 p-4 leading-relaxed">{it.stimulus}</div>
              )}
              <div className="mt-4 space-y-5">
                {it.questions.map((q, qi) => {
                  const key = `${pi}-${ii}-${qi}`;
                  const sel = answers[key];
                  return (
                    <fieldset key={qi}>
                      <legend className="font-semibold">{q.prompt}</legend>
                      <div className="mt-2 grid gap-2">
                        {q.options.map((o, oi) => {
                          const state = review ? (oi === q.answer ? "correct" : oi === sel ? "wrong" : undefined) : sel === oi ? "selected" : undefined;
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={review}
                              data-state={state}
                              onClick={() => onAnswer?.(key, oi)}
                              className="choice !py-2.5 text-[15px]"
                            >
                              <span className="mr-2 font-bold text-ink-soft">{String.fromCharCode(65 + oi)}.</span>
                              {o}
                            </button>
                          );
                        })}
                      </div>
                      {review && q.explain && <p className="mt-2 text-sm text-ink-soft">💡 {q.explain}</p>}
                      {review && sel === undefined && <p className="mt-1 text-sm font-semibold text-rouge">Bạn chưa trả lời câu này.</p>}
                    </fieldset>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
