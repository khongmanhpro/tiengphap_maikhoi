"use client";

import { useMemo, useState } from "react";
import { hashString, seededShuffle, cn } from "@/lib/utils";
import { playFrench } from "@/lib/audio/player";
import { CheckBar, type Status } from "./CheckBar";
import type { ExerciseProps } from "./types";

export function Match({ exercise: ex, onDone }: ExerciseProps<"match">) {
  const seed = hashString(ex.pairs.map((p) => p.fr).join("|"));
  const left = useMemo(() => seededShuffle(ex.pairs.map((_, i) => i), seed), [ex.pairs, seed]);
  const right = useMemo(() => seededShuffle(ex.pairs.map((_, i) => i), seed + 7), [ex.pairs, seed]);
  const [selL, setSelL] = useState<number | null>(null);
  const [selR, setSelR] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [wrong, setWrong] = useState<[number, number] | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const finished = done.length === ex.pairs.length;
  const status: Status = finished ? (mistakes <= 1 ? "correct" : "wrong") : "idle";

  const attempt = (l: number | null, r: number | null) => {
    if (l === null || r === null) return;
    if (l === r) {
      setDone((d) => [...d, l]);
      setSelL(null);
      setSelR(null);
    } else {
      setMistakes((m) => m + 1);
      setWrong([l, r]);
      setTimeout(() => {
        setWrong(null);
        setSelL(null);
        setSelR(null);
      }, 550);
    }
  };

  const cell = (active: boolean, matched: boolean, isWrong: boolean) =>
    cn(
      "w-full rounded-xl border-[2.5px] border-ink px-3 py-3 text-left font-semibold shadow-[0_3px_0_0_var(--ink)] transition",
      matched && "border-menthe/60 bg-menthe-soft text-ink/50 shadow-none",
      !matched && active && "border-bleu bg-bleu-soft shadow-[0_3px_0_0_var(--bleu)]",
      !matched && !active && "bg-card hover:bg-paper-2",
      isWrong && "animate-[wiggle_0.25s_ease-in-out_2] border-rouge bg-rouge-soft",
    );

  return (
    <div>
      <h3 className="font-display text-2xl font-extrabold">Nối từ với nghĩa</h3>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="space-y-3">
          {left.map((i) => (
            <button
              key={i}
              type="button"
              disabled={done.includes(i)}
              className={cell(selL === i, done.includes(i), wrong?.[0] === i)}
              onClick={() => {
                playFrench(ex.pairs[i].fr);
                setSelL(i);
                attempt(i, selR);
              }}
            >
              {ex.pairs[i].fr}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {right.map((i) => (
            <button
              key={i}
              type="button"
              disabled={done.includes(i)}
              className={cell(selR === i, done.includes(i), wrong?.[1] === i)}
              onClick={() => {
                setSelR(i);
                attempt(selL, i);
              }}
            >
              {ex.pairs[i].vi}
            </button>
          ))}
        </div>
      </div>
      <CheckBar
        status={status}
        canCheck={false}
        onCheck={() => {}}
        onContinue={() => onDone(status === "correct")}
        explain={finished ? (mistakes ? `Bạn nối sai ${mistakes} lần.` : "Không sai lần nào!") : undefined}
        checkLabel="Nối hết các cặp"
      />
    </div>
  );
}
