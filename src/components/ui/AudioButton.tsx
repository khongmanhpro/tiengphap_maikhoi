"use client";

import { useState } from "react";
import { Volume2, Snail } from "lucide-react";
import { playFrench } from "@/lib/audio/player";
import type { Voice } from "@/lib/audio/hash";
import { cn } from "@/lib/utils";

type Props = {
  text: string;
  voice?: Voice;
  size?: "sm" | "md" | "lg";
  showSlow?: boolean;
  className?: string;
  label?: string;
};

export function AudioButton({ text, voice = "f", size = "md", showSlow = false, className, label }: Props) {
  const [playing, setPlaying] = useState<"normal" | "slow" | null>(null);

  const play = async (slow: boolean) => {
    setPlaying(slow ? "slow" : "normal");
    await playFrench(text, { voice, slow });
    setPlaying(null);
  };

  const dim = size === "lg" ? "h-16 w-16" : size === "sm" ? "h-8 w-8" : "h-11 w-11";
  const icon = size === "lg" ? 30 : size === "sm" ? 15 : 20;

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={() => play(false)}
        aria-label={label ?? `Nghe: ${text}`}
        title="Nghe"
        className={cn(
          dim,
          "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ink bg-bleu text-white shadow-[0_3px_0_0_var(--ink)] transition active:translate-y-[3px] active:shadow-none",
          playing === "normal" && "animate-pulse bg-rouge",
        )}
      >
        <Volume2 size={icon} strokeWidth={2.5} />
      </button>
      {showSlow && (
        <button
          type="button"
          onClick={() => play(true)}
          aria-label={`Nghe chậm: ${text}`}
          title="Nghe chậm"
          className={cn(
            size === "lg" ? "h-12 w-12" : "h-9 w-9",
            "inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ink bg-beurre text-ink shadow-[0_3px_0_0_var(--ink)] transition active:translate-y-[3px] active:shadow-none",
            playing === "slow" && "animate-pulse",
          )}
        >
          <Snail size={size === "lg" ? 22 : 17} strokeWidth={2.5} />
        </button>
      )}
    </span>
  );
}
