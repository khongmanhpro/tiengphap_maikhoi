"use client";

import { useState } from "react";
import { BookOpen, Headphones, RotateCcw } from "lucide-react";
import type { ListeningSection, ReadingSection } from "@/lib/content/schema";
import { AudioButton } from "@/components/ui/AudioButton";
import { QuestionBlock } from "@/components/quiz/QuestionBlock";
import { progress } from "@/lib/progress/store";

/** Bài đọc hiểu / nghe hiểu trong bài học: làm bài → kiểm tra → xem giải thích (và transcript) */
export function Comprehension({ section }: { section: ReadingSection | ListeningSection }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const [rewarded, setRewarded] = useState(false);
  const listening = section.type === "listening";
  const total = section.questions.length;
  const correct = section.questions.filter((q, i) => answers[`c-${i}`] === q.answer).length;
  const answered = Object.keys(answers).length;

  const check = () => {
    setChecked(true);
    // XP nhỏ, chỉ một lần mỗi lần mở bài: 1 XP mỗi câu đúng
    if (!rewarded && correct > 0) {
      progress.addXp(correct);
      setRewarded(true);
    }
  };

  return (
    <div>
      {section.intro && <p className="mt-2 text-ink-soft">{section.intro}</p>}

      {listening ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-bleu-soft p-4">
          <AudioButton text={section.script} size="lg" showSlow label="Nghe đoạn hội thoại" />
          <p className="text-sm">
            Nghe bao nhiêu lần cũng được — bấm 🐢 để nghe chậm. Lần đầu đừng nhìn câu hỏi, chỉ đoán xem ai đang nói chuyện, ở đâu, về việc gì.
          </p>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border-2 border-ink bg-beurre-soft/60 p-5">
          <p lang="fr" className="whitespace-pre-line text-[17px] leading-relaxed">
            {section.text}
          </p>
          {section.glossary && section.glossary.length > 0 && (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer font-semibold text-bleu">Từ khó ({section.glossary.length})</summary>
              <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                {section.glossary.map((g) => (
                  <li key={g.fr}>
                    <span lang="fr" className="font-semibold italic">
                      {g.fr}
                    </span>{" "}
                    — {g.vi}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      <div className="mt-4">
        <QuestionBlock
          kind="reading"
          item={{ questions: section.questions }}
          keyPrefix="c"
          label={`${total} câu hỏi`}
          answers={answers}
          onAnswer={(k, v) => setAnswers((a) => ({ ...a, [k]: v }))}
          review={checked}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!checked ? (
          <button type="button" className="btn btn-primary" onClick={check} disabled={answered === 0}>
            Kiểm tra {answered < total && `(${answered}/${total})`}
          </button>
        ) : (
          <>
            <span className="chip bg-ink text-paper">
              {correct}/{total} câu đúng
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setAnswers({});
                setChecked(false);
              }}
            >
              <RotateCcw size={15} /> Làm lại
            </button>
          </>
        )}
      </div>

      {listening && checked && (
        <details className="mt-4 rounded-xl bg-paper-2 p-4" open>
          <summary className="cursor-pointer font-semibold">Transcript</summary>
          <p lang="fr" className="mt-2 whitespace-pre-line leading-relaxed">
            {section.script}
          </p>
        </details>
      )}
    </div>
  );
}

export function ComprehensionIcon({ type }: { type: "reading" | "listening" }) {
  return type === "listening" ? <Headphones /> : <BookOpen />;
}
