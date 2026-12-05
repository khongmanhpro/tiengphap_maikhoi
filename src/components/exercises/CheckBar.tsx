"use client";

import { CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type Status = "idle" | "correct" | "accent" | "wrong";

type Props = {
  status: Status;
  canCheck: boolean;
  onCheck: () => void;
  onContinue: () => void;
  answer?: string;
  explain?: string;
  onSkip?: () => void;
  checkLabel?: string;
};

/** Thanh kiểm tra đáp án dùng chung cho mọi dạng bài tập */
export function CheckBar({ status, canCheck, onCheck, onContinue, answer, explain, onSkip, checkLabel = "Kiểm tra" }: Props) {
  const done = status !== "idle";
  const ok = status === "correct" || status === "accent";
  return (
    <div
      className={cn(
        "mt-6 rounded-2xl border-[2.5px] border-ink p-4 transition-colors",
        !done && "border-dashed border-ink/30",
        status === "correct" && "animate-pop bg-menthe-soft",
        status === "accent" && "animate-pop bg-beurre-soft",
        status === "wrong" && "animate-pop bg-rouge-soft",
      )}
      aria-live="polite"
    >
      {done && (
        <div className="mb-3 flex gap-3">
          {status === "correct" && <CheckCircle2 className="shrink-0 text-menthe" size={28} />}
          {status === "accent" && <AlertCircle className="shrink-0 text-ink" size={28} />}
          {status === "wrong" && <XCircle className="shrink-0 text-rouge" size={28} />}
          <div>
            <div className="font-display text-xl font-extrabold">
              {status === "correct" ? pick(["Chính xác!", "Très bien !", "Parfait !", "Bravo !"]) : status === "accent" ? "Gần đúng — chú ý dấu nhé!" : "Chưa đúng rồi"}
            </div>
            {answer && (status !== "correct" || explain) && (
              <div className="mt-0.5">
                <span className="text-sm text-ink-soft">Đáp án: </span>
                <span className="font-bold">{answer}</span>
              </div>
            )}
            {explain && <div className="mt-1 text-sm text-ink-soft">{explain}</div>}
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        {!done && onSkip ? (
          <button type="button" onClick={onSkip} className="text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
            Bỏ qua
          </button>
        ) : (
          <span />
        )}
        {done ? (
          <button type="button" autoFocus onClick={onContinue} className={cn("btn", ok ? "btn-menthe" : "btn-rouge")}>
            Tiếp tục
          </button>
        ) : (
          <button type="button" onClick={onCheck} disabled={!canCheck} className="btn btn-primary">
            {checkLabel}
          </button>
        )}
      </div>
    </div>
  );
}

let n = 0;
function pick(arr: string[]) {
  n = (n + 1) % arr.length;
  return arr[n];
}
