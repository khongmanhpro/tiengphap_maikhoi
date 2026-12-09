"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ClipboardCheck, Compass, FileText, Search, Table2, Type, X } from "lucide-react";
import { fold } from "@/lib/utils";

type Entry = { t: string; d: string; u: string; k: "bai" | "ngu-phap" | "tu" | "dong-tu" | "cam-nang" | "de-thi" };

const KIND: Record<Entry["k"], { label: string; icon: typeof Search; rank: number }> = {
  bai: { label: "Bài học", icon: BookOpen, rank: 0 },
  "ngu-phap": { label: "Ngữ pháp", icon: FileText, rank: 1 },
  "dong-tu": { label: "Động từ", icon: Table2, rank: 2 },
  tu: { label: "Từ vựng", icon: Type, rank: 3 },
  "cam-nang": { label: "Cẩm nang", icon: Compass, rank: 4 },
  "de-thi": { label: "Đề thi", icon: ClipboardCheck, rank: 5 },
};

const QUICK = [
  { href: "/ngu-phap", label: "Ngữ pháp A1 → B2" },
  { href: "/chia-dong-tu", label: "Chia động từ" },
  { href: "/tu-vung", label: "Từ vựng theo cấp" },
  { href: "/kiem-tra-dau-vao", label: "Kiểm tra trình độ" },
];

let indexPromise: Promise<(Entry & { f: string; fd: string })[]> | null = null;
function loadIndex() {
  indexPromise ??= fetch("/du-lieu/tim-kiem.json")
    .then((r) => (r.ok ? (r.json() as Promise<Entry[]>) : Promise.reject(new Error(String(r.status)))))
    .then((list) => list.map((e) => ({ ...e, f: fold(e.t), fd: fold(e.d) })));
  indexPromise.catch(() => (indexPromise = null));
  return indexPromise;
}

/** Nút kính lúp + hộp tìm kiếm toàn site (phím tắt "/" hoặc Ctrl/⌘+K) */
export function SearchButton() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Tìm kiếm"
        title="Tìm kiếm (phím /)"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-card hover:bg-paper-2"
      >
        <Search size={17} />
      </button>
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState<Awaited<ReturnType<typeof loadIndex>> | null>(null);
  const [failed, setFailed] = useState(false);
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    loadIndex().then(setIndex, () => setFailed(true));
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const results = useMemo(() => {
    const k = fold(q.trim());
    if (!index || k.length < 2) return [];
    const words = k.split(/\s+/);
    return index
      .map((e) => {
        if (!words.every((w) => e.f.includes(w) || e.fd.includes(w))) return null;
        // ưu tiên: khớp đầu tiêu đề > có trong tiêu đề > chỉ trong mô tả
        const score = (e.f.startsWith(k) ? 0 : e.f.includes(k) ? 10 : 20) + KIND[e.k].rank;
        return { e, score };
      })
      .filter((x): x is { e: (typeof index)[number]; score: number } => x !== null)
      .sort((a, b) => a.score - b.score || a.e.t.length - b.e.t.length)
      .slice(0, 30)
      .map((x) => x.e);
  }, [q, index]);

  const go = useCallback(
    (u: string) => {
      onClose();
      router.push(u);
    },
    [onClose, router],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 p-3 pt-[8vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Tìm kiếm" className="sticker flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden bg-card">
        <div className="flex items-center gap-3 border-b-2 border-ink px-4 py-3">
          <Search size={20} className="shrink-0 text-ink-soft" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(s + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(s - 1, 0));
              } else if (e.key === "Enter" && results[sel]) go(results[sel].u);
            }}
            placeholder="Tìm bài, ngữ pháp, từ, động từ… (không cần dấu)"
            className="w-full bg-transparent text-lg outline-none"
            aria-label="Từ khoá"
          />
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-full p-1 text-ink-soft hover:bg-paper-2">
            <X size={20} />
          </button>
        </div>
        <div className="overflow-y-auto p-2">
          {q.trim().length < 2 ? (
            <div className="p-3">
              <p className="text-sm font-semibold text-ink-soft">Tra cứu nhanh</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK.map((x) => (
                  <Link key={x.href} href={x.href} onClick={onClose} className="chip hover:bg-bleu-soft">
                    {x.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : failed ? (
            <p className="p-4 text-ink-soft">Không tải được dữ liệu tìm kiếm. Kiểm tra mạng rồi thử lại.</p>
          ) : !index ? (
            <p className="p-4 text-ink-soft">Đang tải…</p>
          ) : results.length === 0 ? (
            <p className="p-4 text-ink-soft">Không tìm thấy « {q} ».</p>
          ) : (
            <ul>
              {results.map((r, i) => {
                const K = KIND[r.k];
                return (
                  <li key={r.u + r.t}>
                    <Link
                      href={r.u}
                      onClick={onClose}
                      onMouseEnter={() => setSel(i)}
                      className={`flex items-start gap-3 rounded-xl px-3 py-2.5 ${i === sel ? "bg-bleu-soft" : ""}`}
                    >
                      <K.icon size={18} className="mt-0.5 shrink-0 text-bleu" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{r.t}</span>
                        <span className="block truncate text-sm text-ink-soft">{r.d}</span>
                      </span>
                      <span className="shrink-0 text-xs font-bold uppercase text-ink-soft">{K.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
