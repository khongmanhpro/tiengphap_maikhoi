"use client";

import type { ExamQuestionPart } from "@/lib/content/schema";
import { ListeningStimulus } from "./ListeningStimulus";

type Item = ExamQuestionPart["items"][number];

type Props = {
  kind: ExamQuestionPart["kind"];
  item: Item;
  /** Tiền tố khoá đáp án, vd. "0-2" → câu "0-2-1" */
  keyPrefix: string;
  label: string;
  answers: Record<string, number>;
  onAnswer?: (key: string, v: number) => void;
  review?: boolean;
  plays?: number;
  maxPlays?: number;
  onPlay?: () => void;
};

/** Một bài trắc nghiệm: đoạn nghe/đọc (nếu có) + các câu hỏi lựa chọn */
export function QuestionBlock({ kind, item, keyPrefix, label, answers, onAnswer, review, plays = 0, maxPlays = 2, onPlay }: Props) {
  return (
    <div className="sticker-sm bg-card p-5">
      <div className="text-xs font-bold uppercase tracking-wide text-ink-soft">{label}</div>
      {item.stimulus &&
        (kind === "listening" ? (
          <div className="mt-2">
            <ListeningStimulus text={item.stimulus} used={plays} maxPlays={maxPlays} onPlay={() => onPlay?.()} review={review} />
          </div>
        ) : (
          <div lang="fr" className="mt-2 whitespace-pre-line rounded-xl border-2 border-ink/20 bg-beurre-soft/60 p-4 leading-relaxed">
            {item.stimulus}
          </div>
        ))}
      <div className="mt-4 space-y-5">
        {item.questions.map((q, qi) => {
          const key = `${keyPrefix}-${qi}`;
          const sel = answers[key];
          return (
            <fieldset key={qi}>
              <legend className="font-semibold" lang="fr">
                {q.prompt}
              </legend>
              <div className="mt-2 grid gap-2">
                {q.options.map((o, oi) => {
                  const state = review ? (oi === q.answer ? "correct" : oi === sel ? "wrong" : undefined) : sel === oi ? "selected" : undefined;
                  return (
                    <button key={oi} type="button" disabled={review} data-state={state} onClick={() => onAnswer?.(key, oi)} className="choice !py-2.5 text-[15px]">
                      <span className="mr-2 font-bold text-ink-soft">{String.fromCharCode(65 + oi)}.</span>
                      <span lang="fr">{o}</span>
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
    </div>
  );
}
