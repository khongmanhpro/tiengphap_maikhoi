"use client";

import { useEffect, useState } from "react";
import { Layers, RotateCcw } from "lucide-react";
import { openMistakes, useProgress } from "@/lib/progress/store";
import { FlashcardReview } from "./FlashcardReview";
import { MistakesReview } from "./MistakesReview";

type Tab = "the" | "loi-sai";

export function ReviewTabs() {
  const p = useProgress();
  const [tab, setTab] = useState<Tab>("the");
  const count = openMistakes(p).length;

  // /on-tap#loi-sai mở thẳng tab lỗi sai
  useEffect(() => {
    const sync = () => setTab(window.location.hash === "#loi-sai" ? "loi-sai" : "the");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", t === "loi-sai" ? "#loi-sai" : window.location.pathname);
  };

  return (
    <>
      <div role="tablist" className="flex gap-2">
        <button type="button" role="tab" aria-selected={tab === "the"} onClick={() => go("the")} className={`btn btn-sm ${tab === "the" ? "btn-primary" : "btn-ghost"}`}>
          <Layers size={16} /> Flashcard
        </button>
        <button type="button" role="tab" aria-selected={tab === "loi-sai"} onClick={() => go("loi-sai")} className={`btn btn-sm ${tab === "loi-sai" ? "btn-primary" : "btn-ghost"}`}>
          <RotateCcw size={16} /> Lỗi sai{count > 0 && <span className="chip bg-rouge px-2 py-0 text-white">{count}</span>}
        </button>
      </div>
      <div className="mt-6">{tab === "the" ? <FlashcardReview /> : <MistakesReview />}</div>
    </>
  );
}
