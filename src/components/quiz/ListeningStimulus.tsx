"use client";

import { Headphones } from "lucide-react";
import { playFrench } from "@/lib/audio/player";

/** Đoạn nghe: giới hạn số lượt khi làm bài, hiện transcript khi xem lại */
export function ListeningStimulus({ text, used, maxPlays, onPlay, review }: { text: string; used: number; maxPlays: number; onPlay: () => void; review?: boolean }) {
  if (review)
    return (
      <details className="rounded-xl bg-paper-2 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Xem transcript</summary>
        <p lang="fr" className="mt-2 whitespace-pre-line italic">
          {text}
        </p>
        <button type="button" onClick={() => playFrench(text)} className="mt-2 text-bleu underline">
          Nghe lại
        </button>
      </details>
    );
  const out = used >= maxPlays;
  return (
    <button
      type="button"
      disabled={out}
      onClick={() => {
        onPlay();
        playFrench(text);
      }}
      className="btn btn-primary btn-sm"
    >
      <Headphones size={16} /> {out ? "Đã hết lượt nghe" : `Nghe (${maxPlays - used} lượt)`}
    </button>
  );
}
