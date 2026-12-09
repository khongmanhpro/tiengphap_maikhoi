"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import type { Exercise } from "@/lib/content/schema";
import { openMistakes, progress, useProgress } from "@/lib/progress/store";
import { ExerciseView } from "@/components/lesson/LessonPractice";

type Bank = Record<string, { title: string; exercises: Exercise[] }>;

let bankPromise: Promise<Bank> | null = null;
function loadBank() {
  bankPromise ??= fetch("/du-lieu/bai-tap.json").then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<Bank>;
  });
  return bankPromise;
}

/** Làm lại các câu đã sai trong bài học; đúng 2 lần liên tiếp thì câu rời khỏi sổ */
export function MistakesReview() {
  const p = useProgress();
  const [bank, setBank] = useState<Bank | null>(null);
  const [error, setError] = useState(false);
  // danh sách cố định cho một lượt ôn, để câu vừa làm không nhảy vị trí
  const [round, setRound] = useState<string[] | null>(null);
  const [pos, setPos] = useState(0);
  const [right, setRight] = useState(0);

  useEffect(() => {
    loadBank()
      .then(setBank)
      .catch(() => {
        bankPromise = null;
        setError(true);
      });
  }, []);

  const open = useMemo(() => openMistakes(p), [p]);
  const usable = useMemo(() => (bank ? open.filter((m) => resolve(bank, m.key)) : []), [bank, open]);

  if (error) return <p className="text-ink-soft">Không tải được dữ liệu bài tập. Kiểm tra mạng rồi tải lại trang nhé.</p>;
  if (!bank) return <p className="text-ink-soft">Đang tải…</p>;

  if (!round) {
    if (!usable.length)
      return (
        <div className="sticker-sm bg-menthe-soft p-6 text-center">
          <CheckCircle2 className="mx-auto text-menthe" size={36} />
          <p className="font-display mt-2 text-xl font-extrabold">Sổ lỗi sai đang trống</p>
          <p className="mt-1 text-sm text-ink-soft">Câu nào bạn làm sai ở lần đầu trong bài học sẽ được ghi vào đây để làm lại.</p>
        </div>
      );
    return (
      <div className="sticker-sm bg-card p-6">
        <p className="font-display text-2xl font-extrabold">{usable.length} câu cần làm lại</p>
        <p className="mt-1 text-sm text-ink-soft">Làm đúng 2 lần (ở 2 lượt khác nhau) thì câu sẽ rời khỏi sổ. Mỗi câu đúng +2 XP.</p>
        <ul className="mt-4 space-y-1 text-sm">
          {groupByLesson(bank, usable.map((m) => m.key)).map(([lk, n]) => (
            <li key={lk} className="flex items-center gap-2">
              <BookOpen size={14} className="text-bleu" />
              <Link href={`/bai-hoc/${lk}`} className="hover:underline">
                {bank[lk].title}
              </Link>
              <span className="text-ink-soft">· {n} câu</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-primary mt-5"
          onClick={() => {
            setRound(usable.slice(0, 15).map((m) => m.key));
            setPos(0);
            setRight(0);
          }}
        >
          Làm lại {Math.min(15, usable.length)} câu <ArrowRight size={17} />
        </button>
      </div>
    );
  }

  if (pos >= round.length)
    return (
      <div className="sticker-sm bg-card p-6 text-center">
        <p className="text-5xl">{right === round.length ? "🎉" : "💪"}</p>
        <p className="font-display mt-2 text-2xl font-extrabold">
          Đúng {right}/{round.length} câu
        </p>
        <button type="button" className="btn btn-primary mt-5" onClick={() => setRound(null)}>
          Xong
        </button>
      </div>
    );

  const key = round[pos];
  const found = resolve(bank, key);
  const lk = key.split("#")[0];
  return (
    <div className="sticker bg-card p-5 sm:p-8">
      <div className="flex items-center justify-between text-sm font-semibold text-ink-soft">
        <Link href={`/bai-hoc/${lk}`} className="hover:underline">
          {bank[lk]?.title}
        </Link>
        <span>
          {pos + 1}/{round.length}
        </span>
      </div>
      <div key={key} className="animate-rise mt-5">
        {found ? (
          <ExerciseView
            exercise={found}
            onDone={(correct, skipped) => {
              if (!skipped) progress.resolveMistake(key, correct);
              if (correct) setRight((r) => r + 1);
              setPos((x) => x + 1);
            }}
          />
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setPos((x) => x + 1)}>
            Câu này đã thay đổi — bỏ qua
          </button>
        )}
      </div>
    </div>
  );
}

function resolve(bank: Bank, key: string): Exercise | undefined {
  const [lk, i] = key.split("#");
  return bank[lk]?.exercises[Number(i)];
}

function groupByLesson(bank: Bank, keys: string[]) {
  const m = new Map<string, number>();
  for (const k of keys) {
    const lk = k.split("#")[0];
    if (bank[lk]) m.set(lk, (m.get(lk) ?? 0) + 1);
  }
  return [...m.entries()];
}
