"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { playFrench } from "@/lib/audio/player";
import { cn } from "@/lib/utils";

/** Từ/cụm tiếng Pháp nằm trong đoạn văn: bấm vào để nghe */
export function SayChip({ text, speech }: { text: string; speech?: string }) {
  const [playing, setPlaying] = useState(false);
  const say = speech ?? text;
  return (
    <button
      type="button"
      onClick={async () => {
        setPlaying(true);
        await playFrench(say);
        setPlaying(false);
      }}
      aria-label={`Nghe: ${say}`}
      title="Bấm để nghe"
      className={cn(
        "mx-0.5 inline-flex items-baseline gap-1 rounded-md border-b-2 border-bleu bg-bleu-soft px-1.5 font-semibold text-ink transition hover:bg-bleu hover:text-white",
        playing && "bg-bleu text-white",
      )}
    >
      <span lang="fr" className="italic">{text}</span>
      <Volume2 size={13} strokeWidth={2.5} className="relative top-[2px] shrink-0" aria-hidden />
    </button>
  );
}
