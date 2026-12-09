"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Keyboard, Trash2 } from "lucide-react";
import { dueCards, dueReverse, progress, reverseUnlocked, useProgress } from "@/lib/progress/store";
import type { SrsDir, SrsItem } from "@/lib/progress/types";
import { AudioButton } from "@/components/ui/AudioButton";
import { playFrench } from "@/lib/audio/player";
import { cn, gradeText } from "@/lib/utils";

const SESSION_SIZE = 20;

const RATINGS = [
  { grade: 1 as const, label: "Quên", cls: "bg-rouge text-white" },
  { grade: 2 as const, label: "Khó", cls: "bg-beurre" },
  { grade: 3 as const, label: "Nhớ", cls: "bg-menthe text-white" },
  { grade: 4 as const, label: "Dễ", cls: "bg-bleu text-white" },
];

/** Bỏ mạo từ đầu từ để "maison" và "la maison" đều được chấp nhận */
function stripArticle(s: string) {
  return s.trim().replace(/^(le|la|les|un|une|des|du)\s+/i, "").replace(/^l['’]\s*/i, "");
}

function checkTyped(input: string, fr: string) {
  const answers = fr.split(/\s*[/;]\s*/).flatMap((a) => [a, stripArticle(a)]);
  const r = gradeText(input, answers);
  return r === "wrong" ? gradeText(stripArticle(input), answers) : r;
}

const SUGGEST = { correct: 3, accent: 2, wrong: 1 } as const;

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
  const dueFr = dueCards(p);
  const dueVi = dueReverse(p);
  const unlocked = all.filter(reverseUnlocked).length;
  const [session, setSession] = useState<string[] | null>(null);
  const [dir, setDir] = useState<SrsDir>("fr");
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState("");
  const [verdict, setVerdict] = useState<"correct" | "accent" | "wrong" | null>(null);
  const [reviewed, setReviewed] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const current: SrsItem | undefined = session ? p.srs[session[0]] : undefined;
  const preview = useMemo(() => (current ? progress.previewCard(current, dir) : null), [current, dir]);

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

  const reset = () => {
    setFlipped(false);
    setTyped("");
    setVerdict(null);
  };

  const start = (d: SrsDir) => {
    setDir(d);
    setSession((d === "fr" ? dueFr : dueVi).slice(0, SESSION_SIZE).map((c) => c.id));
    setReviewed(0);
    reset();
  };

  const flip = () => {
    if (!current) return;
    if (dir === "vi") {
      if (!typed.trim()) return;
      setVerdict(checkTyped(typed, current.fr));
      playFrench(current.fr);
    }
    setFlipped(true);
  };

  const rate = (grade: 1 | 2 | 3 | 4) => {
    if (!current || !session) return;
    progress.reviewCard(current.id, grade, dir);
    setReviewed((r) => r + 1);
    // "Quên" → đưa thẻ về cuối phiên để gặp lại
    const rest = session.slice(1);
    setSession(grade === 1 ? [...rest, current.id] : rest);
    reset();
  };

  if (session && session.length && current) {
    const suggested = verdict ? SUGGEST[verdict] : null;
    return (
      <div>
        <div className="mb-4 flex items-center justify-between text-sm font-semibold text-ink-soft">
          <span>Đã ôn {reviewed} · còn {session.length} thẻ</span>
          <button type="button" onClick={() => setSession(null)} className="underline-offset-4 hover:underline">
            Dừng
          </button>
        </div>
        <div className="sticker relative flex min-h-[300px] flex-col items-center justify-center bg-card p-8 text-center">
          <span className="chip absolute left-4 top-4 bg-paper-2">{dir === "vi" ? "Việt → Pháp · gõ từ" : "Pháp → Việt"}</span>
          {dir === "fr" ? (
            <div key={`fr-${current.id}`} className="animate-pop">
              <div className="font-display text-4xl font-extrabold sm:text-5xl">{current.fr}</div>
              {current.ipa && <div className="mt-1 text-ink-soft">{current.ipa}</div>}
              <div className="mt-4 flex justify-center">
                <AudioButton text={current.fr} showSlow />
              </div>
            </div>
          ) : (
            <div key={`vi-${current.id}`} className="animate-pop w-full">
              <div className="font-display text-3xl font-extrabold">{current.vi}</div>
              <form
                className="mx-auto mt-6 max-w-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!flipped) flip();
                }}
              >
                <input
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  disabled={flipped}
                  placeholder="Gõ từ tiếng Pháp…"
                  aria-label="Đáp án tiếng Pháp"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  lang="fr"
                  className={cn(
                    "w-full rounded-2xl border-[2.5px] border-ink bg-paper px-4 py-3 text-center text-xl font-semibold outline-none focus:ring-4 focus:ring-bleu/30",
                    verdict === "correct" && "bg-menthe-soft",
                    verdict === "accent" && "bg-beurre-soft",
                    verdict === "wrong" && "bg-rouge-soft",
                  )}
                />
              </form>
            </div>
          )}
          {flipped && (
            <div className="animate-rise mt-6 w-full border-t-[2.5px] border-dashed border-ink/25 pt-5">
              {dir === "fr" ? (
                <div className="text-2xl font-semibold">{current.vi}</div>
              ) : (
                <>
                  <div className="text-sm font-bold">
                    {verdict === "correct" ? "✓ Chính xác!" : verdict === "accent" ? "Gần đúng — để ý dấu" : "Chưa đúng — đáp án:"}
                  </div>
                  <div className="font-display mt-1 flex items-center justify-center gap-2 text-3xl font-extrabold">
                    {current.fr} <AudioButton text={current.fr} size="sm" />
                  </div>
                  {current.ipa && <div className="text-ink-soft">{current.ipa}</div>}
                </>
              )}
            </div>
          )}
        </div>

        {!flipped ? (
          <button type="button" onClick={flip} disabled={dir === "vi" && !typed.trim()} className="btn btn-primary mt-6 w-full">
            {dir === "vi" ? "Kiểm tra" : "Xem đáp án"}
          </button>
        ) : (
          <div className="mt-6 grid grid-cols-4 gap-2">
            {RATINGS.map((r) => (
              <button
                key={r.grade}
                type="button"
                onClick={() => rate(r.grade)}
                className={cn("btn !flex-col !gap-1 !px-2 !py-3", r.cls, suggested === r.grade && "ring-4 ring-ink/40")}
              >
                <span>{r.label}</span>
                {preview && <span className="text-xs font-semibold opacity-80">{fmtInterval(preview[r.grade])}</span>}
              </button>
            ))}
          </div>
        )}
        {flipped && suggested && <p className="mt-2 text-center text-xs text-ink-soft">Gợi ý theo câu bạn gõ — bạn vẫn có thể chọn mức khác.</p>}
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
        <Stat value={dueFr.length + dueVi.length} label="đến hạn" cls="bg-rouge-soft" />
        <Stat value={all.length} label="tổng số thẻ" cls="bg-bleu-soft" />
        <Stat value={learned} label="đã thuộc" cls="bg-menthe-soft" />
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => start("fr")} disabled={!dueFr.length} className="btn btn-primary">
          {dueFr.length ? `Ôn ${Math.min(dueFr.length, SESSION_SIZE)} thẻ Pháp → Việt` : "Hết thẻ Pháp → Việt hôm nay 🎉"}
        </button>
        <button type="button" onClick={() => start("vi")} disabled={!dueVi.length} className="btn btn-ghost">
          <Keyboard size={17} />
          {dueVi.length ? `Gõ ${Math.min(dueVi.length, SESSION_SIZE)} thẻ Việt → Pháp` : unlocked ? "Hết thẻ Việt → Pháp" : "Việt → Pháp: chưa mở"}
        </button>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        Chiều Việt → Pháp (tự gõ lại từ) mở cho từng thẻ khi bạn đã thuộc chiều Pháp → Việt{unlocked ? ` — đã mở ${unlocked} thẻ` : ""}.
      </p>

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
