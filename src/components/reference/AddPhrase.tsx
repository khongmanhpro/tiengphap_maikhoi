"use client";

import { Check, Plus } from "lucide-react";
import { progress, srsId, useProgress } from "@/lib/progress/store";
import { cn } from "@/lib/utils";

/** Nút ➕ nhỏ: thêm một câu (hội thoại, ví dụ) vào bộ flashcard */
export function AddPhrase({ fr, vi, source, className }: { fr: string; vi: string; source?: string; className?: string }) {
  const p = useProgress();
  const has = Boolean(p.srs[srsId(fr)]);
  return (
    <button
      type="button"
      onClick={() => !has && progress.addCards([{ fr, vi, source }])}
      aria-label={has ? `Đã có trong bộ ôn: ${fr}` : `Thêm vào ôn tập: ${fr}`}
      title={has ? "Đã có trong bộ ôn tập" : "Thêm câu này vào ôn tập"}
      aria-pressed={has}
      className={cn(
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink/20 text-ink-soft transition hover:border-ink hover:text-ink",
        has && "border-menthe bg-menthe-soft text-menthe hover:border-menthe hover:text-menthe",
        className,
      )}
    >
      {has ? <Check size={14} strokeWidth={3} /> : <Plus size={14} strokeWidth={3} />}
    </button>
  );
}
