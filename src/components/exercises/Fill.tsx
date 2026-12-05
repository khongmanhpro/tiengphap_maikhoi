"use client";

import { useState } from "react";
import { gradeText } from "@/lib/utils";
import { playFrench } from "@/lib/audio/player";
import { CheckBar, type Status } from "./CheckBar";
import type { ExerciseProps } from "./types";

export function Fill({ exercise: ex, onDone }: ExerciseProps<"fill">) {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [before, after] = ex.sentence.split("___");

  const check = () => {
    const r = gradeText(value, ex.answers);
    setStatus(r);
    playFrench(before + ex.answers[0] + after);
  };

  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wide text-ink-soft">Điền vào chỗ trống</p>
      <p className="mt-1 text-ink-soft">{ex.vi}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim() && status === "idle") check();
        }}
        className="font-display mt-5 flex flex-wrap items-center gap-x-2 gap-y-3 text-2xl font-bold leading-relaxed"
      >
        {before && <span>{before.trim()}</span>}
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={status !== "idle"}
          aria-label="Từ cần điền"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="input-field w-40 !py-1.5 text-center !text-2xl"
          style={{ width: `${Math.max(6, ex.answers[0].length + 3)}ch` }}
        />
        {after && <span>{after.trim()}</span>}
      </form>
      {ex.hint && status === "idle" && <p className="font-hand mt-3 text-lg text-bleu">Gợi ý: {ex.hint}</p>}
      <AccentKeys onKey={(k) => setValue((v) => v + k)} disabled={status !== "idle"} />
      <CheckBar
        status={status}
        canCheck={value.trim().length > 0}
        onCheck={check}
        onContinue={() => onDone(status !== "wrong")}
        answer={ex.answers.join(" / ")}
        explain={ex.explain}
      />
    </div>
  );
}

/** Bàn phím nhỏ các ký tự có dấu của tiếng Pháp */
export function AccentKeys({ onKey, disabled }: { onKey: (k: string) => void; disabled?: boolean }) {
  return (
    <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Chèn ký tự có dấu">
      {["é", "è", "ê", "à", "â", "ç", "î", "ô", "ù", "û", "ë", "ï", "œ"].map((k) => (
        <button
          key={k}
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onKey(k)}
          className="h-9 w-9 rounded-lg border-2 border-ink bg-card text-lg font-semibold shadow-[0_2px_0_0_var(--ink)] active:translate-y-[2px] active:shadow-none disabled:opacity-40"
        >
          {k}
        </button>
      ))}
    </div>
  );
}
