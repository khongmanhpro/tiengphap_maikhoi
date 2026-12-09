"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Layers } from "lucide-react";
import { dueCards, dueReverse, useProgress } from "@/lib/progress/store";
import type { ProgressState } from "@/lib/progress/types";
import { cn, LEVEL_LABEL } from "@/lib/utils";

export type HubDeck = { id: string; level: string; title: string; titleFr?: string; kind: "bai" | "mo-rong"; words: string[] };

const LV_BAR: Record<string, string> = { a1: "bg-menthe", a2: "bg-bleu", b1: "bg-beurre", b2: "bg-rouge" };

function deckStats(d: HubDeck, p: ProgressState) {
  let learned = 0;
  let mastered = 0;
  for (const id of d.words) {
    const s = p.srs[id];
    if (!s) continue;
    learned++;
    // "thuộc": đã qua giai đoạn học và lịch ôn đã giãn ra ít nhất 7 ngày
    if (s.card.state === 2 && s.card.scheduled_days >= 7) mastered++;
  }
  return { learned, mastered, total: d.words.length };
}

const href = (id: string) => `/tu-vung/hoc?bo=${encodeURIComponent(id)}`;

/** Tổng quan + "Học tiếp" */
export function VocabOverview({ decks, totalWords }: { decks: HubDeck[]; totalWords: number }) {
  const p = useProgress();
  const ids = new Set(decks.flatMap((d) => d.words));
  const learned = [...ids].filter((id) => p.srs[id]).length;
  const due = dueCards(p).length + dueReverse(p).length;
  const leeches = Object.values(p.srs).filter((s) => ids.has(s.id) && s.card.lapses >= 2).length;
  // bắt đầu từ cấp của bài kiểm tra đầu vào (nếu có), lấy bộ đầu tiên còn từ mới
  const startLevel = p.placement && p.placement.level !== "zero" ? p.placement.level : "a1";
  const order = ["a1", "a2", "b1", "b2"];
  const fromIdx = decks.findIndex((d) => order.indexOf(d.level) >= order.indexOf(startLevel));
  const rotated = [...decks.slice(Math.max(0, fromIdx)), ...decks.slice(0, Math.max(0, fromIdx))];
  const next = rotated.find((d) => d.words.some((id) => !p.srs[id]));
  const nextNew = next ? next.words.filter((id) => !p.srs[id]).length : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      {next ? (
        <Link href={href(next.id)} className="sticker group flex flex-col justify-between gap-4 bg-bleu p-6 text-white transition hover:-translate-y-1 sm:p-8">
          <span className="text-sm font-bold uppercase tracking-wide opacity-90">
            {learned ? "Học tiếp" : "Bắt đầu"} · {LEVEL_LABEL[next.level]} · còn {nextNew} từ mới
          </span>
          <span className="font-display text-3xl font-extrabold leading-tight">{next.title}</span>
          <span className="inline-flex items-center gap-2 font-bold">
            Học 6 từ mới (~5 phút) <ArrowRight className="transition group-hover:translate-x-1" />
          </span>
        </Link>
      ) : (
        <div className="sticker bg-menthe p-6 text-white sm:p-8">
          <div className="font-display text-3xl font-extrabold">Bạn đã học hết {totalWords} từ! 🎉</div>
          <p className="mt-2">Giờ chỉ cần ôn đúng hẹn để giữ chúng trong trí nhớ dài hạn.</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Stat value={`${learned}`} label={`/ ${totalWords.toLocaleString("vi-VN")} từ đã học`} cls="bg-menthe-soft" />
        <Link href="/on-tap" className="sticker-sm block bg-rouge-soft p-4 transition hover:-translate-y-0.5">
          <div className="font-display text-3xl font-extrabold">{due}</div>
          <div className="text-sm text-ink-soft">thẻ đến hạn ôn →</div>
        </Link>
        <Link href="/tu-vung/giong-tu" className="sticker-sm block bg-bleu-soft p-4 transition hover:-translate-y-0.5">
          <div className="font-display text-2xl font-extrabold">
            <span className="text-bleu">le</span>/<span className="text-rouge">la</span>
          </div>
          <div className="text-sm text-ink-soft">luyện giống danh từ →</div>
        </Link>
        {leeches > 0 ? (
          <Link href={href("tu-kho")} className="sticker-sm block bg-beurre-soft p-4 transition hover:-translate-y-0.5">
            <div className="font-display text-3xl font-extrabold">{leeches}</div>
            <div className="text-sm text-ink-soft">từ hay quên — học lại →</div>
          </Link>
        ) : (
          <Stat value="0" label="từ hay quên" cls="bg-beurre-soft" />
        )}
      </div>
    </div>
  );
}

function Stat({ value, label, cls }: { value: string; label: string; cls: string }) {
  return (
    <div className={cn("sticker-sm p-4", cls)}>
      <div className="font-display text-3xl font-extrabold">{value}</div>
      <div className="text-sm text-ink-soft">{label}</div>
    </div>
  );
}

/** Các bộ từ theo cấp, có tiến độ từng bộ */
export function DeckBoard({ decks }: { decks: HubDeck[] }) {
  const p = useProgress();
  const levels = ["a1", "a2", "b1", "b2"];
  const initial = p.placement && p.placement.level !== "zero" ? p.placement.level : "a1";
  const [lv, setLv] = useState(initial);
  // tiến độ đọc từ máy sau khi trang hiện: mở đúng tab cấp của bài kiểm tra đầu vào
  useEffect(() => setLv(initial), [initial]);
  const shown = decks.filter((d) => d.level === lv);
  return (
    <div>
      <div role="tablist" aria-label="Cấp độ" className="flex flex-wrap gap-2">
        {levels.map((l) => {
          const ds = decks.filter((d) => d.level === l);
          const total = ds.reduce((n, d) => n + d.words.length, 0);
          const learned = ds.reduce((n, d) => n + deckStats(d, p).learned, 0);
          return (
            <button
              key={l}
              role="tab"
              aria-selected={lv === l}
              type="button"
              onClick={() => setLv(l)}
              className={cn("chip !px-4 !py-2 text-base", lv === l ? "bg-ink text-paper" : "bg-card hover:bg-bleu-soft")}
            >
              {LEVEL_LABEL[l]}
              <span className="text-xs font-semibold opacity-75">
                {learned}/{total}
              </span>
            </button>
          );
        })}
      </div>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((d) => {
          const s = deckStats(d, p);
          const pct = Math.round((s.learned / s.total) * 100);
          const done = s.learned === s.total;
          return (
            <li key={d.id}>
              <Link href={href(d.id)} className="sticker-sm group flex h-full flex-col bg-card p-4 transition hover:-translate-y-0.5">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-display text-lg font-extrabold leading-snug">{d.title.replace(/ — từ mở rộng$/, "")}</span>
                  {d.kind === "mo-rong" ? (
                    <span className="chip shrink-0 bg-beurre-soft text-xs">➕ mở rộng</span>
                  ) : (
                    <span className="chip shrink-0 bg-paper-2 text-xs">
                      <Layers size={12} /> bài học
                    </span>
                  )}
                </span>
                {d.titleFr && <span className="font-hand text-ink-soft">{d.titleFr}</span>}
                <span className="mt-auto pt-3">
                  <span className="flex items-center justify-between text-xs font-semibold text-ink-soft">
                    <span>
                      {s.learned}/{s.total} từ{s.mastered ? ` · ${s.mastered} đã thuộc` : ""}
                    </span>
                    <span className={cn("inline-flex items-center gap-1", done ? "text-menthe" : "text-bleu")}>
                      {done ? (
                        <>
                          <Check size={14} /> Ôn lại
                        </>
                      ) : s.learned ? (
                        "Học tiếp →"
                      ) : (
                        "Bắt đầu →"
                      )}
                    </span>
                  </span>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full border-[1.5px] border-ink bg-paper-2">
                    <span className={cn("block h-full", LV_BAR[d.level])} style={{ width: `${pct}%` }} />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
