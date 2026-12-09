"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { fold } from "@/lib/utils";

type V = { inf: string; vi: string; slug: string; level: string; group: string };

/** Ô lọc động từ theo tiếng Pháp hoặc nghĩa tiếng Việt (không cần gõ dấu) */
export function VerbFinder({ verbs }: { verbs: V[] }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const k = fold(q.trim());
    return k ? verbs.filter((v) => fold(v.inf).includes(k) || fold(v.vi).includes(k)) : verbs;
  }, [q, verbs]);
  return (
    <div>
      <label className="sticker-sm flex items-center gap-3 bg-card px-4 py-3">
        <Search size={20} className="text-ink-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm: aller, đi, prendre, lấy…"
          className="w-full bg-transparent text-lg outline-none"
          aria-label="Tìm động từ"
        />
      </label>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((v) => (
          <li key={v.slug}>
            <Link href={`/chia-dong-tu/${v.slug}`} className="flex items-baseline gap-2 rounded-xl border-2 border-ink/15 bg-card px-3 py-2 transition hover:border-ink hover:bg-bleu-soft">
              <span lang="fr" className="font-bold">
                {v.inf}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">{v.vi}</span>
              <span className="chip px-1.5 py-0 text-[11px]">{v.level.toUpperCase()}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-6 text-ink-soft">Chưa có động từ này trong bảng. Thử gõ dạng nguyên mẫu (vd. « aller »).</p>}
    </div>
  );
}
