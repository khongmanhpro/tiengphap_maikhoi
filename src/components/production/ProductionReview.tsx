"use client";

import { useState } from "react";
import { Bot, CheckCircle2, ClipboardCheck, Loader2, Sparkles, BookOpenCheck } from "lucide-react";
import type { Rubric } from "@/lib/content/schema";
import type { GradeResult } from "@/lib/grading/types";
import { GRADE_MIN_CHARS } from "@/lib/grading/types";
import { requestGrade, useAiGrading } from "@/lib/grading/client";
import { progress, useProgress } from "@/lib/progress/store";
import { AudioButton } from "@/components/ui/AudioButton";
import { cn } from "@/lib/utils";

type Props = {
  taskId: string;
  kind: "writing" | "speaking";
  rubric: Rubric;
  checklist: string[];
  model: string;
  /** Bài làm (bài viết, hoặc bản ghi lời nói) */
  text: string;
};

export function ProductionReview({ taskId, kind, rubric, checklist, model, text }: Props) {
  const rubricMax = rubric.criteria.reduce((n, c) => n + c.max, 0);
  const saved = useProgress().productions?.[taskId];
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [self, setSelf] = useState<Record<string, number>>({});
  const [savedSelf, setSavedSelf] = useState<number | null>(null);
  const selfTotal = Object.values(self).reduce((a, b) => a + b, 0);
  const allScored = rubric.criteria.every((c) => self[c.id] !== undefined);

  return (
    <div className="mt-6 space-y-6">
      {/* 1. Yêu cầu đề */}
      <section className="rounded-2xl border-2 border-ink bg-card p-5">
        <h4 className="font-display flex items-center gap-2 text-lg font-extrabold">
          <ClipboardCheck size={20} /> 1. Bài của bạn đã đủ ý chưa?
        </h4>
        <p className="mt-1 text-sm text-ink-soft">Thiếu một ý đề yêu cầu là mất điểm nặng ở tiêu chí « consigne ». Đánh dấu những ý bạn đã làm.</p>
        <ul className="mt-3 space-y-2">
          {checklist.map((c, i) => (
            <li key={i}>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-paper-2 px-3 py-2.5">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 accent-[var(--menthe)]"
                  checked={!!checked[i]}
                  onChange={(e) => setChecked((s) => ({ ...s, [i]: e.target.checked }))}
                />
                <span className={cn(checked[i] && "text-ink-soft line-through decoration-menthe decoration-2")}>{c}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Tự chấm */}
      <section className="rounded-2xl border-2 border-ink bg-card p-5">
        <h4 className="font-display flex items-center gap-2 text-lg font-extrabold">
          <CheckCircle2 size={20} /> 2. Tự chấm theo barème
        </h4>
        <p className="mt-1 text-sm text-ink-soft">
          {rubric.title}. {rubric.description} Hãy đọc lại bài và chấm thật khắt khe — giám khảo thật sẽ không dễ hơn bạn đâu.
        </p>
        <ul className="mt-4 space-y-4">
          {rubric.criteria.map((c) => (
            <li key={c.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold" lang="fr">
                  {c.label}
                </span>
                <span className="text-sm font-bold text-ink-soft">/{c.max}</span>
              </div>
              <p className="text-sm text-ink-soft">{c.vi}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Array.from({ length: Math.floor(c.max) + 1 }, (_, v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSelf((s) => ({ ...s, [c.id]: v }))}
                    aria-pressed={self[c.id] === v}
                    className={cn(
                      "h-9 min-w-9 rounded-lg border-2 border-ink px-2 text-sm font-bold transition",
                      self[c.id] === v ? "bg-ink text-paper" : "bg-paper-2 hover:bg-beurre-soft",
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-beurre-soft px-4 py-3">
          <span className="font-semibold">
            Tổng tự chấm:{" "}
            <span className="font-display text-2xl font-extrabold">
              {selfTotal}/{rubricMax}
            </span>
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!allScored}
            onClick={() => {
              progress.recordProduction(taskId, "self", selfTotal, rubricMax);
              setSavedSelf(selfTotal);
            }}
          >
            {savedSelf === selfTotal ? "Đã lưu ✓" : allScored ? "Lưu điểm" : "Chấm đủ các tiêu chí"}
          </button>
        </div>
        {saved && (saved.self !== undefined || saved.ai !== undefined) && (
          <p className="mt-2 text-sm text-ink-soft">
            Điểm cao nhất đã lưu: {saved.self !== undefined && <>tự chấm {saved.self}/{saved.total}</>}
            {saved.self !== undefined && saved.ai !== undefined && " · "}
            {saved.ai !== undefined && <>AI chấm ≈ {saved.ai}/{saved.total}</>}
          </p>
        )}
      </section>

      {/* 3. AI chấm */}
      <AiGrade taskId={taskId} kind={kind} text={text} rubricMax={rubricMax} />

      {/* 4. Bài mẫu */}
      <details className="group rounded-2xl border-2 border-ink bg-menthe-soft p-5">
        <summary className="font-display flex cursor-pointer items-center gap-2 text-lg font-extrabold">
          <BookOpenCheck size={20} /> {kind === "writing" ? "Xem bài mẫu" : "Xem bài nói mẫu"}
        </summary>
        <div className="mt-3 flex items-start gap-3">
          <AudioButton text={model} size="sm" label="Nghe bài mẫu" />
          <p lang="fr" className="whitespace-pre-line leading-relaxed">
            {model}
          </p>
        </div>
        <p className="mt-3 text-sm text-ink-soft">Bài mẫu chỉ là một cách làm. Đừng học thuộc — hãy học cách bố cục, từ nối và cấu trúc câu.</p>
      </details>
    </div>
  );
}

function AiGrade({ taskId, kind, text, rubricMax }: { taskId: string; kind: "writing" | "speaking"; text: string; rubricMax: number }) {
  const { status, setRemaining } = useAiGrading();
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<GradeResult | null>(null);
  const [error, setError] = useState("");

  if (!status?.enabled) return null;

  const run = async () => {
    setState("loading");
    setError("");
    try {
      const { result, remaining } = await requestGrade(taskId, text);
      setResult(result);
      setRemaining(remaining);
      setState("done");
      // quy điểm AI về thang của cả barème (phần phát âm AI không chấm được)
      progress.recordProduction(taskId, "ai", Math.round((result.score / Math.max(result.max, 1)) * rubricMax * 2) / 2, rubricMax);
    } catch (e) {
      setError((e as Error).message);
      setState("error");
    }
  };

  const tooShort = text.trim().length < GRADE_MIN_CHARS;

  return (
    <section className="rounded-2xl border-2 border-ink bg-bleu-soft p-5">
      <h4 className="font-display flex items-center gap-2 text-lg font-extrabold">
        <Bot size={20} /> 3. Nhờ AI chấm chi tiết
      </h4>
      <p className="mt-1 text-sm text-ink-soft">
        AI chấm theo đúng barème trên, chỉ ra lỗi sai kèm giải thích tiếng Việt và viết lại bài cho chuẩn.
        {kind === "speaking" && " AI chỉ đọc được bản ghi lời nói, nên phần phát âm bạn tự chấm."} Điểm AI là tham khảo, không thay giám khảo thật.
      </p>

      {state !== "done" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" onClick={run} disabled={state === "loading" || tooShort || status.remaining <= 0}>
            {state === "loading" ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            {state === "loading" ? "AI đang đọc bài…" : "AI chấm bài này"}
          </button>
          <span className="text-sm text-ink-soft">
            {state === "loading"
              ? "Thường mất 30–60 giây, đừng đóng trang nhé."
              : tooShort
                ? "Bài còn quá ngắn để chấm."
                : status.remaining > 0
                  ? `Còn ${status.remaining} lượt hôm nay.`
                  : "Hôm nay bạn đã hết lượt AI chấm."}
          </span>
        </div>
      )}
      {state === "error" && <p className="mt-3 rounded-xl bg-rouge-soft px-4 py-3 text-sm font-semibold text-rouge">{error}</p>}

      {result && <GradeView result={result} />}
    </section>
  );
}

function GradeView({ result }: { result: GradeResult }) {
  const pct = Math.round((result.score / Math.max(result.max, 1)) * 100);
  return (
    <div className="animate-pop mt-5 space-y-5">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-ink bg-card p-4">
        <div className="font-display text-5xl font-extrabold">
          {result.score}
          <span className="text-2xl text-ink-soft">/{result.max}</span>
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip bg-ink text-paper">Trình độ thể hiện ≈ {result.estimatedLevel}</span>
            <span className="chip bg-card">{pct}%</span>
          </div>
          <p className="mt-2 text-[15px] leading-relaxed">{result.summary}</p>
        </div>
      </div>
      {result.selfOnly.length > 0 && (
        <p className="text-sm text-ink-soft">
          Chưa tính: {result.selfOnly.map((c) => `${c.label} (/${c.max})`).join(", ")} — bạn tự chấm phần này ở mục 2. Barème đầy đủ: /{result.rubricMax}.
        </p>
      )}

      <ul className="space-y-3">
        {result.criteria.map((c) => (
          <li key={c.id} className="rounded-xl bg-card p-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold" lang="fr">
                {c.label}
              </span>
              <span className="font-display font-extrabold">
                {c.score}/{c.max}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-2">
              <div className={cn("h-full rounded-full", c.score / c.max >= 0.7 ? "bg-menthe" : c.score / c.max >= 0.4 ? "bg-beurre" : "bg-rouge")} style={{ width: `${(c.score / c.max) * 100}%` }} />
            </div>
            {c.comment && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{c.comment}</p>}
          </li>
        ))}
      </ul>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-menthe-soft p-4">
          <div className="font-bold">👍 Điểm mạnh</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {result.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-beurre-soft p-4">
          <div className="font-bold">🎯 Cần cải thiện</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {result.improvements.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      </div>

      {result.corrections.length > 0 && (
        <div>
          <div className="font-bold">✏️ Sửa lỗi ({result.corrections.length})</div>
          <ul className="mt-2 space-y-2">
            {result.corrections.map((c, i) => (
              <li key={i} className="rounded-xl bg-card p-3 text-[15px]">
                <div lang="fr">
                  <span className="text-rouge line-through decoration-2">{c.original}</span>
                  <span className="mx-2 text-ink-soft">→</span>
                  <span className="font-semibold text-menthe">{c.corrected}</span>
                </div>
                <p className="mt-1 text-sm text-ink-soft">{c.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl border-2 border-dashed border-ink/40 bg-card p-4">
        <div className="flex items-center gap-3 font-bold">
          <AudioButton text={result.improvedVersion} size="sm" label="Nghe bản đã sửa" /> Bản viết lại cho chuẩn
        </div>
        <p lang="fr" className="mt-2 whitespace-pre-line leading-relaxed">
          {result.improvedVersion}
        </p>
      </div>
    </div>
  );
}
