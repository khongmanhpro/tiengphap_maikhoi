"use client";

import { useEffect, useState } from "react";
import { AudioButton } from "@/components/ui/AudioButton";
import { playFrench, stopAudio } from "@/lib/audio/player";
import { gradeText } from "@/lib/utils";
import { AccentKeys } from "./Fill";
import { CheckBar, type Status } from "./CheckBar";
import type { ExerciseProps } from "./types";

export function Dictation({ exercise: ex, onDone }: ExerciseProps<"dictation">) {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    playFrench(ex.fr);
    return () => stopAudio();
  }, [ex.fr]);

  const check = () => setStatus(gradeText(value, [ex.fr]));

  return (
    <div>
      <h3 className="font-display text-2xl font-extrabold">Nghe và viết lại câu tiếng Pháp</h3>
      <div className="mt-5 flex items-center gap-4">
        <AudioButton text={ex.fr} size="lg" showSlow />
        <span className="font-hand text-lg text-ink-soft">Nghe bao nhiêu lần cũng được!</span>
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (value.trim() && status === "idle") check();
          }
        }}
        disabled={status !== "idle"}
        rows={2}
        placeholder="Gõ câu bạn nghe được…"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Câu bạn nghe được"
        className="input-field mt-5 resize-none"
      />
      <AccentKeys onKey={(k) => setValue((v) => v + k)} disabled={status !== "idle"} />
      <CheckBar
        status={status}
        canCheck={value.trim().length > 0}
        onCheck={check}
        onContinue={() => onDone(status !== "wrong")}
        answer={ex.fr}
        explain={status !== "idle" ? ex.vi : undefined}
      />
    </div>
  );
}
