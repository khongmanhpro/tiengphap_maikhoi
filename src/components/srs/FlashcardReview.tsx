"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Trash2 } from "lucide-react";
import { dueCards, progress, useProgress } from "@/lib/progress/store";
import type { SrsItem } from "@/lib/progress/types";
import { AudioButton } from "@/components/ui/AudioButton";
import { playFrench } from "@/lib/audio/player";
import { cn } from "@/lib/utils";

const SESSION_SIZE = 20;

const RATINGS = [
  { grade: 1 as const, label: "Quên", cls: "bg-rouge text-white" },
  { grade: 2 as const, label: "Khó", cls: "bg-beurre" },
  { grade: 3 as const, label: "Nhớ", cls: "bg-menthe text-white" },
  { grade: 4 as const, label: "Dễ", cls: "bg-bleu text-white" },
];

function fmtInterval(d: Date) {
  const mins = Math.max(1, Math.round((d.getTime() - Date.now()) / 60000));
  if (mins < 60) return `${mins} phút`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} giờ`;
  const days = Math.round(hours / 24);
  if (days < 31) return `${days} ngày`;
  const months = Math.round(days / 30);
  return months < 12 ? `${months} tháng` : `${(days / 365).toFixed(1)} năm`;
}

export function FlashcardReview() {
  const p = useProgress();
  const all = Object.values(p.srs);
  const due = dueCards(p);
  const [session, setSession] = useState<string[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const current: SrsItem | undefined = session ? p.srs[session[0]] : undefined;
  const preview = useMemo(() => (current ? progress.previewCard(current) : null), [current]);

  if (!all.length) {
    return (
      <div className="sticker bg-card p-8 text-center">
        <div className="text-5xl">🗂️</div>
        <h2 className="font-display mt-3 text-2xl font-extrabold">Bộ thẻ còn trống</h2>
        <p className="mt-2 text-ink-soft">Hoàn thành một bài học, từ vựng của bài sẽ tự động vào đây.</p>
        <Link href="/lo-trinh" className="btn btn-primary mt-6">
          Đến lộ trình
        </Link>
      </div>
    );
  }

  const start = () => {
    setSession(due.slice(0, SESSION_SIZE).map((c) => c.id));
    setReviewed(0);
    setFlipped(false);
  };

  const flip = () => {
    setFlipped(true);
    if (current && reverse) playFrench(current.fr);
  };

  const rate = (grade: 1 | 2 | 3 | 4) => {
    if (!current || !session) return;
    progress.reviewCard(current.id, grade);
    setReviewed((r) => r + 1);
    // "Quên" → đưa thẻ về cuối phiên để gặp lại
    const rest = session.slice(1);
    setSession(grade === 1 ? [...rest, current.id] : rest);
    setFlipped(false);
  };

  if (session && session.length && current) {
    return (
      <div>
        <div className="mb-4 flex items-center justify-between text-sm font-semibold text-ink-soft">
          <span>Đã ôn {reviewed} · còn {session.length} thẻ</span>
          <button type="button" onClick={() => setSession(null)} className="underline-offset-4 hover:underline">
            Dừng
          </button>
        </div>
        <div className="sticker relative flex min-h-[300px] flex-col items-center justify-center bg-card p-8 text-center" style={{ perspective: 800 }}>
          <span className="chip absolute left-4 top-4 bg-paper-2">{reverse ? "Việt → Pháp" : "Pháp → Việt"}</span>
          {!reverse || flipped ? (
            <div key={`fr-${current.id}`} className="animate-pop">
              <div className="font-display text-4xl font-extrabold sm:text-5xl">{current.fr}</div>
              {current.ipa && <div className="mt-1 text-ink-soft">{current.ipa}</div>}
              <div className="mt-4 flex justify-center">
                <AudioButton text={current.fr} showSlow />
              </div>
            </div>
          ) : (
            <div className="font-display animate-pop text-3xl font-extrabold">{current.vi}</div>
          )}
          {flipped && (
            <div className="animate-rise mt-6 w-full border-t-[2.5px] border-dashed border-ink/25 pt-5 text-2xl font-semibold">
              {reverse ? <span className="text-base text-ink-soft">{current.vi}</span> : current.vi}
            </div>
          )}
        </div>

        {!flipped ? (
          <button type="button" onClick={flip} className="btn btn-primary mt-6 w-full">
            Xem đáp án
          </button>
        ) : (
          <div className="mt-6 grid grid-cols-4 gap-2">
            {RATINGS.map((r) => (
              <button key={r.grade} type="button" onClick={() => rate(r.grade)} className={cn("btn !flex-col !gap-1 !px-2 !py-3", r.cls)}>
                <span>{r.label}</span>
                {preview && <span className="text-xs font-semibold opacity-80">{fmtInterval(preview[r.grade])}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const learned = all.filter((c) => c.card.state === 2).length;

  return (
    <div>
      {session && (
        <div className="sticker animate-pop mb-6 bg-menthe-soft p-5 text-center">
          <div className="text-4xl">✨</div>
          <div className="font-display mt-1 text-2xl font-extrabold">Xong phiên ôn!</div>
          <div className="text-ink-soft">Bạn vừa ôn {reviewed} lượt thẻ.</div>
        </div>
      )}
      <div className="grid grid-cols-3 gap-3">
        <Stat value={due.length} label="đến hạn" cls="bg-rouge-soft" />
        <Stat value={all.length} label="tổng số thẻ" cls="bg-bleu-soft" />
        <Stat value={learned} label="đã thuộc" cls="bg-menthe-soft" />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={start} disabled={!due.length} className="btn btn-primary flex-1">
          {due.length ? `Ôn ${Math.min(due.length, SESSION_SIZE)} thẻ ngay` : "Hôm nay hết thẻ cần ôn 🎉"}
        </button>
        <button type="button" onClick={() => setReverse((r) => !r)} className="btn btn-ghost" title="Đổi chiều thẻ">
          <ArrowLeftRight size={17} /> {reverse ? "Việt → Pháp" : "Pháp → Việt"}
        </button>
      </div>

      <button type="button" onClick={() => setShowAll((s) => !s)} className="mt-8 text-sm font-semibold text-ink-soft underline underline-offset-4">
        {showAll ? "Ẩn" : "Xem"} danh sách {all.length} thẻ
      </button>
      {showAll && (
        <ul className="mt-3 divide-y-2 divide-ink/10 rounded-2xl border-2 border-ink bg-card">
          {all
            .sort((a, b) => a.card.due.localeCompare(b.card.due))
            .map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                <AudioButton text={c.fr} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.fr}</div>
                  <div className="truncate text-sm text-ink-soft">{c.vi}</div>
                </div>
                <span className="shrink-0 text-xs text-ink-soft">
                  {new Date(c.card.due) <= new Date() ? "đến hạn" : `sau ${fmtInterval(new Date(c.card.due))}`}
                </span>
                <button type="button" onClick={() => progress.removeCard(c.id)} aria-label={`Xoá thẻ ${c.fr}`} className="rounded-full p-1.5 text-ink-soft hover:bg-rouge-soft hover:text-rouge">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ value, label, cls }: { value: number; label: string; cls: string }) {
  return (
    <div className={`sticker-sm ${cls} p-4 text-center`}>
      <div className="font-display text-3xl font-extrabold">{value}</div>
      <div className="text-sm text-ink-soft">{label}</div>
    </div>
  );
}
