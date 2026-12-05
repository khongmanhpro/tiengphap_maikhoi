"use client";

import { useEffect, useState } from "react";
import { AudioButton } from "@/components/ui/AudioButton";
import { playFrench, stopAudio } from "@/lib/audio/player";
import { CheckBar, type Status } from "./CheckBar";
import type { ExerciseProps } from "./types";

export function Mcq({ exercise: ex, onDone }: ExerciseProps<"mcq">) {
  const [sel, setSel] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (ex.audio) playFrench(ex.audio);
    return () => stopAudio();
  }, [ex.audio]);

  const check = () => {
    if (sel === null) return;
    setStatus(sel === ex.answer ? "correct" : "wrong");
  };

  return (
    <div>
      <h3 className="font-display text-2xl font-extrabold leading-snug">{ex.prompt}</h3>
      {ex.audio && (
        <div className="mt-4">
          <AudioButton text={ex.audio} size="lg" showSlow />
        </div>
      )}
      <div className="mt-5 grid gap-3">
        {ex.options.map((o, i) => {
          const state =
            status !== "idle" ? (i === ex.answer ? "correct" : i === sel ? "wrong" : undefined) : i === sel ? "selected" : undefined;
          return (
            <button key={i} type="button" className="choice flex items-center gap-3" data-state={state} disabled={status !== "idle"} onClick={() => setSel(i)}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink/40 text-sm font-bold text-ink-soft">
                {i + 1}
              </span>
              {o}
            </button>
          );
        })}
      </div>
      <CheckBar
        status={status}
        canCheck={sel !== null}
        onCheck={check}
        onContinue={() => onDone(status === "correct")}
        answer={ex.options[ex.answer]}
        explain={ex.explain}
      />
    </div>
  );
}
