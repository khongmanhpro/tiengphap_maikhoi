"use client";

import { useMemo, useState } from "react";
import { hashString, normalize, seededShuffle } from "@/lib/utils";
import { playFrench } from "@/lib/audio/player";
import { CheckBar, type Status } from "./CheckBar";
import type { ExerciseProps } from "./types";

/** Tách câu thành các mảnh; dấu câu đứng riêng (« ? », « ! ») được gắn vào từ trước */
export function splitWords(s: string) {
  const out: string[] = [];
  for (const t of s.split(/\s+/).filter(Boolean)) {
    if (/^[?!:;»]$/.test(t) && out.length) out[out.length - 1] += " " + t;
    else out.push(t);
  }
  return out;
}

export function Reorder({ exercise: ex, onDone }: ExerciseProps<"reorder">) {
  const words = useMemo(() => splitWords(ex.fr), [ex.fr]);
  const bank = useMemo(() => {
    const idx = words.map((_, i) => i);
    let s = seededShuffle(idx, hashString(ex.fr));
    if (s.every((v, i) => v === i) && idx.length > 1) s = [...s.slice(1), s[0]];
    return s;
  }, [words, ex.fr]);
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<Status>("idle");

  const toggle = (i: number) => {
    if (status !== "idle") return;
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  };

  const check = () => {
    const built = picked.map((i) => words[i]).join(" ");
    setStatus(normalize(built) === normalize(ex.fr) ? "correct" : "wrong");
    playFrench(ex.fr);
  };

  return (
    <div>
      <h3 className="font-display text-2xl font-extrabold">Sắp xếp thành câu đúng</h3>
      <p className="mt-1 text-lg text-ink-soft">« {ex.vi} »</p>

      <div className="mt-5 flex min-h-[4.5rem] flex-wrap content-start gap-2 rounded-2xl border-[2.5px] border-dashed border-ink/40 bg-card/60 p-3">
        {picked.length === 0 && <span className="font-hand self-center px-1 text-lg text-ink-soft">Chạm vào các từ bên dưới…</span>}
        {picked.map((i) => (
          <button key={i} type="button" onClick={() => toggle(i)} className="animate-pop rounded-xl border-2 border-ink bg-bleu-soft px-3 py-2 font-semibold shadow-[0_3px_0_0_var(--ink)]">
            {words[i]}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {bank.map((i) => {
          const used = picked.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              disabled={used || status !== "idle"}
              className={`rounded-xl border-2 border-ink px-3 py-2 font-semibold shadow-[0_3px_0_0_var(--ink)] transition active:translate-y-[3px] active:shadow-none ${used ? "border-ink/20 bg-paper-2 text-transparent shadow-none" : "bg-card"}`}
            >
              {words[i]}
            </button>
          );
        })}
      </div>

      <CheckBar status={status} canCheck={picked.length === words.length} onCheck={check} onContinue={() => onDone(status === "correct")} answer={ex.fr} />
    </div>
  );
}
