import type { ReactNode } from "react";
import { Lightbulb, Languages } from "lucide-react";

/** Phần đề bài dùng chung cho bài viết và bài nói */
export function TaskPrompt({ icon, title, chips, prompt, promptVi, tips }: { icon: ReactNode; title: string; chips: string[]; prompt: string; promptVi?: string; tips?: string[] }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-display flex items-center gap-2 text-xl font-extrabold">
          {icon} {title}
        </h3>
        {chips.map((c) => (
          <span key={c} className="chip bg-paper-2">
            {c}
          </span>
        ))}
      </div>
      <div lang="fr" className="mt-3 whitespace-pre-line rounded-xl border-2 border-ink/20 bg-beurre-soft/60 p-4 italic leading-relaxed">
        {prompt}
      </div>
      {(promptVi || tips?.length) && (
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {promptVi && (
            <details className="w-full">
              <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-bleu">
                <Languages size={15} /> Dịch đề
              </summary>
              <p className="mt-1 whitespace-pre-line text-ink-soft">{promptVi}</p>
            </details>
          )}
          {tips && tips.length > 0 && (
            <details className="w-full">
              <summary className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-bleu">
                <Lightbulb size={15} /> Gợi ý làm bài
              </summary>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-ink-soft">
                {tips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

export function formatClock(sec: number) {
  const s = Math.max(0, sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
