"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { progress, srsId, useProgress } from "@/lib/progress/store";

type Item = { fr: string; vi: string; ipa?: string };

/** Nút thêm một nhóm từ vào bộ flashcard ôn tập */
export function AddToReview({ items, source, label = "Thêm vào ôn tập" }: { items: Item[]; source: string; label?: string }) {
  const p = useProgress();
  const [added, setAdded] = useState<number | null>(null);
  const missing = items.filter((i) => !p.srs[srsId(i.fr)]).length;
  if (missing === 0)
    return (
      <span className="chip bg-menthe-soft">
        <Check size={14} /> {added ? `Đã thêm ${added} từ` : "Đã có trong bộ ôn"}
      </span>
    );
  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={() => setAdded(progress.addCards(items.map((i) => ({ ...i, source }))))}
    >
      <Plus size={15} /> {label} ({missing})
    </button>
  );
}
