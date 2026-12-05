"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { AudioButton } from "@/components/ui/AudioButton";
import { bestScore, isSpeechSupported, listenFrench, type WordScore } from "@/lib/speech/recognize";
import { cn } from "@/lib/utils";
import { CheckBar, type Status } from "./CheckBar";
import type { ExerciseProps } from "./types";

export const PASS_ACCURACY = 70;

/** Nút micro + chấm điểm phát âm; dùng chung cho bài tập và trang luyện phát âm */
export function SpeechPractice({ text, onScored }: { text: string; onScored: (accuracy: number) => void }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [result, setResult] = useState<{ words: WordScore[]; accuracy: number; said: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const handle = useRef<{ stop: () => void } | null>(null);

  useEffect(() => setSupported(isSpeechSupported()), []);

  const start = async () => {
    setError(null);
    setResult(null);
    setInterim("");
    setListening(true);
    const h = listenFrench(setInterim);
    handle.current = h;
    try {
      const alts = await h.result;
      if (!alts.length) {
        setError("Chưa nghe thấy gì. Hãy nói to và rõ hơn nhé.");
      } else {
        const r = bestScore(text, alts);
        setResult(r);
        onScored(r.accuracy);
      }
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg === "not-allowed" || msg === "service-not-allowed" ? "Bạn cần cho phép trình duyệt dùng micro." : "Không nhận diện được giọng nói. Thử lại nhé.");
    } finally {
      setListening(false);
    }
  };

  if (supported === false) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-ink/40 p-4 text-sm text-ink-soft">
        Trình duyệt này chưa hỗ trợ nhận diện giọng nói tiếng Pháp. Hãy dùng <strong>Chrome</strong>, <strong>Edge</strong> hoặc <strong>Safari</strong> để được chấm phát âm. Bạn vẫn có thể nghe mẫu và đọc theo.
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => (listening ? handle.current?.stop() : start())}
          aria-label={listening ? "Dừng ghi âm" : "Bấm để nói"}
          className={cn(
            "relative flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-ink text-white shadow-[0_5px_0_0_var(--ink)] transition active:translate-y-[5px] active:shadow-none",
            listening ? "bg-rouge" : "bg-menthe",
          )}
        >
          {listening && <span className="absolute inset-0 animate-ping rounded-full bg-rouge/40" />}
          {listening ? <Square size={28} fill="currentColor" /> : <Mic size={34} />}
        </button>
        <div className="text-sm text-ink-soft">
          {listening ? (interim ? <span className="italic">« {interim} »</span> : "Đang nghe… hãy đọc câu trên") : "Bấm micro rồi đọc to câu tiếng Pháp"}
        </div>
      </div>
      {error && <p className="mt-3 text-sm font-semibold text-rouge">{error}</p>}
      {result && (
        <div className="mt-4 rounded-2xl border-2 border-ink bg-card p-4">
          <div className="flex flex-wrap gap-x-2 gap-y-1 text-xl font-bold">
            {result.words.map((w, i) => (
              <span key={i} className={w.ok ? "text-menthe" : "text-rouge underline decoration-wavy underline-offset-4"}>
                {w.word}
              </span>
            ))}
          </div>
          <div className="mt-2 text-sm text-ink-soft">
            Máy nghe được: <span className="italic">« {result.said} »</span> · Độ chính xác{" "}
            <strong className={result.accuracy >= PASS_ACCURACY ? "text-menthe" : "text-rouge"}>{result.accuracy}%</strong>
          </div>
        </div>
      )}
    </div>
  );
}

export function Speak({ exercise: ex, onDone }: ExerciseProps<"speak">) {
  const [best, setBest] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("idle");

  return (
    <div>
      <h3 className="font-display text-2xl font-extrabold">Đọc to câu này</h3>
      <div className="sticker-sm mt-5 flex items-start gap-3 bg-card p-4">
        <AudioButton text={ex.fr} showSlow />
        <div>
          <div className="text-2xl font-bold">{ex.fr}</div>
          <div className="text-ink-soft">{ex.vi}</div>
        </div>
      </div>
      <div className="mt-6">
        <SpeechPractice text={ex.fr} onScored={(a) => setBest((b) => Math.max(b ?? 0, a))} />
      </div>
      <CheckBar
        status={status}
        canCheck={best !== null}
        onCheck={() => setStatus((best ?? 0) >= PASS_ACCURACY ? "correct" : "wrong")}
        onContinue={() => onDone(status === "correct")}
        onSkip={() => onDone(false, true)}
        checkLabel="Xong"
        explain={status === "wrong" ? "Nghe lại mẫu, đọc chậm và rõ từng từ rồi thử lại ở lần ôn sau nhé." : undefined}
      />
    </div>
  );
}
