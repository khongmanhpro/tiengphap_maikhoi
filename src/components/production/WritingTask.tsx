"use client";

import { useEffect, useRef, useState } from "react";
import { PenLine, Timer, Pencil } from "lucide-react";
import type { Rubric, WritingTask as Task } from "@/lib/content/schema";
import { cn, countWords } from "@/lib/utils";
import { ProductionReview } from "./ProductionReview";
import { TaskPrompt, formatClock } from "./TaskPrompt";

const draftKey = (id: string) => `mk-draft:${id}`;

export function WritingTask({ task, rubric }: { task: Task; rubric: Rubric }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"write" | "review">("write");
  const [left, setLeft] = useState<number | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // khôi phục bản nháp đã gõ trên máy này
  useEffect(() => {
    try {
      const d = window.localStorage.getItem(draftKey(task.id));
      if (d) setText(d);
    } catch {
      /* bỏ qua */
    }
  }, [task.id]);

  useEffect(() => {
    if (left === null || left <= 0 || phase !== "write") return;
    const t = setTimeout(() => setLeft((s) => (s === null ? s : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [left, phase]);

  const onChange = (v: string) => {
    setText(v);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        if (v.trim()) window.localStorage.setItem(draftKey(task.id), v);
        else window.localStorage.removeItem(draftKey(task.id));
      } catch {
        /* bỏ qua */
      }
    }, 400);
  };

  const words = countWords(text);
  const under = words < task.minWords;
  const over = task.maxWords !== undefined && words > task.maxWords;
  const range = task.maxWords ? `${task.minWords}–${task.maxWords} mots` : `≥ ${task.minWords} mots`;

  const submit = () => {
    if (under && !window.confirm(`Bài mới có ${words} từ, đề yêu cầu tối thiểu ${task.minWords} từ — thi thật sẽ bị trừ điểm. Vẫn nộp bài?`)) return;
    setPhase("review");
  };

  return (
    <div className="sticker-sm bg-card p-5 sm:p-6">
      <TaskPrompt
        icon={<PenLine size={20} />}
        title={task.title}
        chips={[task.level, range, ...(task.minutes ? [`${task.minutes} phút`] : [])]}
        prompt={task.prompt}
        promptVi={task.promptVi}
        tips={task.tips}
      />

      {phase === "write" ? (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`w-${task.id}`} className="font-semibold">
              Bài viết của bạn
            </label>
            {task.minutes &&
              (left === null ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLeft(task.minutes! * 60)}>
                  <Timer size={16} /> Bấm giờ {task.minutes} phút
                </button>
              ) : (
                <span className={cn("chip font-mono text-sm", left <= 0 ? "bg-rouge text-white" : left < 120 ? "bg-beurre" : "bg-paper-2")}>
                  <Timer size={14} /> {left <= 0 ? "Hết giờ!" : formatClock(left)}
                </span>
              ))}
          </div>
          <textarea
            id={`w-${task.id}`}
            lang="fr"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="sentences"
            value={text}
            onChange={(e) => onChange(e.target.value)}
            rows={12}
            placeholder="Écrivez votre texte ici…"
            className="input-field mt-2 min-h-[260px] w-full resize-y font-sans leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className={cn("chip text-sm", under ? "bg-rouge-soft text-rouge" : over ? "bg-beurre" : "bg-menthe-soft text-menthe")}>
              {words} mots · {under ? `thiếu ${task.minWords - words}` : over ? `thừa ${words - task.maxWords!}` : "đủ số từ ✓"}
            </span>
            <button type="button" className="btn btn-primary" onClick={submit} disabled={words === 0}>
              Nộp bài & chấm
            </button>
          </div>
          <p className="mt-2 text-xs text-ink-soft">Bài viết chỉ lưu nháp trên trình duyệt này. Kiểm tra chính tả đã tắt — giống phòng thi thật.</p>
        </>
      ) : (
        <>
          <details className="mt-4 rounded-xl bg-paper-2 p-4" open>
            <summary className="cursor-pointer font-semibold">
              Bài đã nộp · {words} mots
            </summary>
            <p lang="fr" className="mt-2 whitespace-pre-line leading-relaxed">
              {text}
            </p>
          </details>
          <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => setPhase("write")}>
            <Pencil size={15} /> Sửa bài rồi chấm lại
          </button>
          <ProductionReview taskId={task.id} kind="writing" rubric={rubric} checklist={task.checklist} model={task.model} text={text} />
        </>
      )}
    </div>
  );
}
