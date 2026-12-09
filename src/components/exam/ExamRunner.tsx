"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Headphones, BookOpen, PenLine, Mic, Puzzle } from "lucide-react";
import { isQuestionPart, type Exam, type ExamPart, type ExamQuestionPart, type Rubric } from "@/lib/content/schema";
import { stopAudio } from "@/lib/audio/player";
import { progress, useProgress } from "@/lib/progress/store";
import { delfVerdict, roundHalf, tcfLevel, tcfProductionLevel, tcfScore } from "@/lib/exam/score";
import { QuestionBlock } from "@/components/quiz/QuestionBlock";
import { WritingTask } from "@/components/production/WritingTask";
import { SpeakingTask } from "@/components/production/SpeakingTask";
import { cn } from "@/lib/utils";

const MAX_PLAYS = 2;

type Flat = { part: number; item: number; q: number; key: string };

export function PartIcon({ kind, size = 18 }: { kind: ExamPart["kind"]; size?: number }) {
  if (kind === "listening") return <Headphones size={size} />;
  if (kind === "reading") return <BookOpen size={size} />;
  if (kind === "grammar") return <Puzzle size={size} />;
  if (kind === "writing") return <PenLine size={size} />;
  return <Mic size={size} />;
}

export function ExamRunner({ exam, rubrics }: { exam: Exam; rubrics: Record<string, Rubric> }) {
  // chỉ số gốc của các phần trắc nghiệm và phần viết/nói
  const objective = useMemo(() => exam.parts.map((p, i) => ({ p, i })).filter((x): x is { p: ExamQuestionPart; i: number } => isQuestionPart(x.p)), [exam]);
  const production = useMemo(() => exam.parts.map((p, i) => ({ p, i })).filter((x) => !isQuestionPart(x.p)), [exam]);
  const flat = useMemo<Flat[]>(
    () => objective.flatMap(({ p, i }) => p.items.flatMap((it, ii) => it.questions.map((_, qi) => ({ part: i, item: ii, q: qi, key: `${i}-${ii}-${qi}` })))),
    [objective],
  );

  const [phase, setPhase] = useState<"intro" | "run" | "result" | "production">("intro");
  const [tab, setTab] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(exam.minutes * 60);

  useEffect(() => {
    if (phase !== "run") return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const total = flat.length;
  const isCorrect = (f: Flat) => answers[f.key] === (exam.parts[f.part] as ExamQuestionPart).items[f.item].questions[f.q].answer;
  const score = flat.filter(isCorrect).length;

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

  const restart = () => {
    setAnswers({});
    setPlays({});
    setLeft(exam.minutes * 60);
    setTab(0);
    setPhase("intro");
    window.scrollTo({ top: 0 });
  };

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
              <PartIcon kind={p.kind} />
              <span className="flex-1 font-semibold">{p.title}</span>
              <span className="text-sm text-ink-soft">
                {isQuestionPart(p) ? `${p.items.reduce((n, it) => n + it.questions.length, 0)} câu` : `${p.tasks.length} đề ${p.kind === "writing" ? "viết" : "nói"}`}
              </span>
            </li>
          ))}
        </ul>
        {objective.length > 0 && (
          <div className="mt-5 rounded-2xl border-2 border-dashed border-ink/30 p-4 text-sm text-ink-soft">
            ⏱ Phần trắc nghiệm: <strong className="text-ink">{exam.minutes} phút</strong>, hết giờ tự nộp bài. Mỗi đoạn nghe được phát tối đa {MAX_PLAYS} lần (thi thật thường chỉ
            nghe 1 lần). Hãy làm ở nơi yên tĩnh, có tai nghe.
            {production.length > 0 && " Phần viết và nói làm sau khi nộp trắc nghiệm, mỗi đề có đồng hồ riêng."}
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {objective.length > 0 ? (
            <button type="button" onClick={() => setPhase("run")} className="btn btn-primary">
              Bắt đầu làm bài
            </button>
          ) : null}
          {production.length > 0 && (
            <button type="button" onClick={() => setPhase("production")} className={cn("btn", objective.length ? "btn-ghost" : "btn-primary")}>
              {objective.length ? "Chỉ làm phần viết & nói" : "Bắt đầu làm bài"}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase === "result" || phase === "production") {
    const done = phase === "result";
    return (
      <div>
        <Scorecard exam={exam} answers={answers} flat={flat} objectiveDone={done} rubrics={rubrics} onRestart={restart} onStart={() => setPhase("run")} />

        {done && objective.length > 0 && (
          <details className="mt-10">
            <summary className="font-display cursor-pointer text-2xl font-extrabold">Xem lại đáp án phần trắc nghiệm</summary>
            {objective.map(({ p, i }) => (
              <PartView key={i} part={p} pi={i} answers={answers} review />
            ))}
          </details>
        )}

        {production.map(({ p, i }) =>
          p.kind === "writing" || p.kind === "speaking" ? (
            <section key={i} className="mt-12">
              <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold">
                <PartIcon kind={p.kind} size={22} /> {p.title}
              </h2>
              <p className="mt-1 text-ink-soft">{p.instructions}</p>
              <div className="mt-4 space-y-6">
                {p.kind === "writing"
                  ? p.tasks.map((t) => <WritingTask key={t.id} task={t} rubric={rubrics[t.rubric]} />)
                  : p.tasks.map((t) => <SpeakingTask key={t.id} task={t} rubric={rubrics[t.rubric]} />)}
              </div>
            </section>
          ) : null,
        )}
      </div>
    );
  }

  const cur = objective[tab];
  const answered = Object.keys(answers).length;

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-4 border-b-2 border-ink bg-paper/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-1.5 overflow-x-auto">
            {objective.map(({ p }, t) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={cn("chip shrink-0", t === tab ? "bg-ink text-paper" : "bg-card")}>
                <PartIcon kind={p.kind} size={13} /> Phần {t + 1}
              </button>
            ))}
          </div>
          <div className={cn("chip shrink-0 font-mono text-sm", left < 120 ? "bg-rouge text-white" : "bg-beurre")}>
            <Clock size={14} /> {Math.max(0, Math.floor(left / 60))}:{String(Math.max(0, left % 60)).padStart(2, "0")}
          </div>
        </div>
      </div>

      <PartView
        part={cur.p}
        pi={cur.i}
        label={`Phần ${tab + 1}`}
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
          {tab > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => setTab(tab - 1)}>
              ← Phần trước
            </button>
          )}
          {tab < objective.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setTab(tab + 1);
                window.scrollTo({ top: 0 });
              }}
            >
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

type SkillRow = { title: string; kind: ExamPart["kind"]; detail: string; value: string; sub?: string; score25?: number };

function Scorecard({
  exam,
  answers,
  flat,
  objectiveDone,
  rubrics,
  onRestart,
  onStart,
}: {
  exam: Exam;
  answers: Record<string, number>;
  flat: Flat[];
  objectiveDone: boolean;
  rubrics: Record<string, Rubric>;
  onRestart: () => void;
  onStart: () => void;
}) {
  const productions = useProgress().productions ?? {};
  const rows: SkillRow[] = [];
  let correctAll = 0;

  exam.parts.forEach((p, pi) => {
    if (isQuestionPart(p)) {
      const fs = flat.filter((f) => f.part === pi);
      const ok = fs.filter((f) => answers[f.key] === p.items[f.item].questions[f.q].answer).length;
      correctAll += ok;
      const pct = (ok / Math.max(fs.length, 1)) * 100;
      if (!objectiveDone) rows.push({ title: p.title, kind: p.kind, detail: `${fs.length} câu`, value: "—", sub: "chưa làm" });
      else if (exam.exam === "delf") rows.push({ title: p.title, kind: p.kind, detail: `${ok}/${fs.length} câu đúng`, value: `${roundHalf(pct / 4)}/25`, score25: roundHalf(pct / 4) });
      else {
        const s = tcfScore(pct);
        rows.push({ title: p.title, kind: p.kind, detail: `${ok}/${fs.length} câu đúng`, value: `${s}`, sub: `≈ ${tcfLevel(s)}` });
      }
    } else {
      const tasks = p.tasks;
      const scored = tasks
        .map((t) => {
          const r = productions[t.id];
          const best = r ? Math.max(r.ai ?? 0, r.self ?? 0) : undefined;
          const max = rubrics[t.rubric]?.criteria.reduce((n, c) => n + c.max, 0) ?? 1;
          return best === undefined ? undefined : best / max;
        })
        .filter((x): x is number => x !== undefined);
      const detail = `${scored.length}/${tasks.length} đề đã chấm`;
      if (!scored.length) rows.push({ title: p.title, kind: p.kind, detail, value: "—", sub: "chưa làm" });
      else {
        const ratio = scored.reduce((a, b) => a + b, 0) / scored.length;
        if (exam.exam === "delf") rows.push({ title: p.title, kind: p.kind, detail, value: `${roundHalf(ratio * 25)}/25`, score25: roundHalf(ratio * 25) });
        else {
          const s20 = roundHalf(ratio * 20);
          // mức CEFR chỉ ước lượng khi đã chấm đủ các task (task dễ điểm cao không có nghĩa là trình độ cao)
          const sub = scored.length === tasks.length ? `≈ ${tcfProductionLevel(s20)}` : `chấm đủ ${tasks.length} đề để ước lượng mức`;
          rows.push({ title: p.title, kind: p.kind, detail, value: `${s20}/20`, sub });
        }
      }
    }
  });

  const total = flat.length;
  const pct = Math.round((correctAll / Math.max(total, 1)) * 100);
  const delfSkills = rows.map((r) => r.score25).filter((x): x is number => x !== undefined);
  const delf = exam.exam === "delf" && delfSkills.length === rows.length ? delfVerdict(delfSkills) : null;

  return (
    <div className="sticker animate-pop bg-card p-6 sm:p-8">
      <div className="text-center">
        <div className="text-sm font-bold uppercase tracking-wider text-ink-soft">{objectiveDone ? "Kết quả" : exam.title}</div>
        {objectiveDone && total > 0 && (
          <>
            <div className="font-display mt-2 text-6xl font-extrabold">
              {correctAll}
              <span className="text-3xl text-ink-soft">/{total}</span>
            </div>
            <div className="mt-1 text-lg font-semibold">{pct}% câu trắc nghiệm đúng</div>
            <p className="mx-auto mt-3 max-w-md text-sm text-ink-soft">{verdict(pct)}</p>
          </>
        )}
      </div>

      <h2 className="font-display mt-6 text-lg font-extrabold">Bảng điểm theo kỹ năng</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl border-2 border-ink bg-paper-2 p-3 text-sm">
            <PartIcon kind={r.kind} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{r.title}</div>
              <div className="text-ink-soft">{r.detail}</div>
            </div>
            <div className="text-right">
              <div className="font-display text-xl font-extrabold">{r.value}</div>
              {r.sub && <div className="text-xs font-bold text-ink-soft">{r.sub}</div>}
            </div>
          </li>
        ))}
      </ul>

      {exam.exam === "delf" && (
        <div className={cn("mt-4 rounded-xl px-4 py-3 text-sm", delf ? (delf.pass ? "bg-menthe-soft" : "bg-rouge-soft") : "bg-beurre-soft")}>
          {delf ? (
            <>
              <strong className="font-display text-lg">{delf.total}/100</strong> — {delf.pass ? "đủ điều kiện đạt (≥ 50/100, không kỹ năng nào dưới 5/25)." : "chưa đạt: cần ≥ 50/100 và mỗi kỹ năng ≥ 5/25."}
            </>
          ) : (
            "Làm đủ 4 kỹ năng để xem tổng điểm /100. DELF đạt khi tổng ≥ 50 và không kỹ năng nào dưới 5/25."
          )}
        </div>
      )}
      {exam.exam === "tcf" && (
        <p className="mt-4 text-sm text-ink-soft">
          Trắc nghiệm TCF tính trên thang 100–699 (mỗi 100 điểm là một mức A1 → C2); viết và nói chấm trên 20. Đề luyện ngắn hơn đề thật nên đây chỉ là <strong>ước lượng</strong>.
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {objectiveDone ? (
          <button type="button" className="btn btn-ghost" onClick={onRestart}>
            Làm lại phần trắc nghiệm
          </button>
        ) : (
          flat.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={onStart}>
              Làm phần trắc nghiệm
            </button>
          )
        )}
      </div>
    </div>
  );
}

type PartViewProps = {
  part: ExamQuestionPart;
  pi: number;
  label?: string;
  answers: Record<string, number>;
  onAnswer?: (key: string, v: number) => void;
  plays?: Record<string, number>;
  onPlay?: (key: string) => void;
  review?: boolean;
};

function PartView({ part, pi, label, answers, onAnswer, plays = {}, onPlay, review }: PartViewProps) {
  return (
    <section className="mt-6">
      <h2 className="font-display text-xl font-extrabold">
        {label ? `${label}: ` : ""}
        {part.title}
      </h2>
      {!review && <p className="mt-1 text-sm text-ink-soft">{part.instructions}</p>}
      <ol className="mt-4 space-y-6">
        {part.items.map((it, ii) => {
          const k = `${pi}-${ii}`;
          return (
            <li key={ii}>
              <QuestionBlock
                kind={part.kind}
                item={it}
                keyPrefix={k}
                label={part.kind === "grammar" ? `Câu ${ii + 1}` : `Bài ${ii + 1}`}
                answers={answers}
                onAnswer={onAnswer}
                review={review}
                plays={plays[k] ?? 0}
                maxPlays={MAX_PLAYS}
                onPlay={() => onPlay?.(k)}
              />
            </li>
          );
        })}
      </ol>
    </section>
  );
}
