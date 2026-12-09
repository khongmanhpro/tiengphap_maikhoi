"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer } from "lucide-react";
import { useProgress } from "@/lib/progress/store";

const NAME_KEY = "mk-cert-name";

/** Chứng nhận hoàn thành cấp độ — chỉ hiện khi đã đạt bài kiểm tra cuối cấp trên trình duyệt này */
export function Certificate({ level, canDo }: { level: string; canDo: string[] }) {
  const p = useProgress();
  const rec = p.levelTests?.[level];
  const [name, setName] = useState("");
  useEffect(() => {
    try {
      setName(localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      /* bỏ qua */
    }
  }, []);
  const save = (v: string) => {
    setName(v);
    try {
      localStorage.setItem(NAME_KEY, v);
    } catch {
      /* bỏ qua */
    }
  };
  const L = level.toUpperCase();

  if (!rec?.passed)
    return (
      <div className="sticker bg-card p-6 text-center">
        <p className="text-5xl">🔒</p>
        <p className="font-display mt-2 text-2xl font-extrabold">Chưa có chứng nhận {L}</p>
        <p className="mt-1 text-ink-soft">Đạt bài kiểm tra cuối cấp {L} để mở chứng nhận này.</p>
        <Link href={`/kiem-tra/${level}`} className="btn btn-primary mt-5">
          Làm bài kiểm tra {L}
        </Link>
      </div>
    );

  const date = new Date(rec.at).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  return (
    <div>
      <div className="print:hidden">
        <label className="block text-sm font-semibold">
          Tên in trên chứng nhận (chỉ lưu trên máy bạn)
          <input
            value={name}
            onChange={(e) => save(e.target.value)}
            maxLength={60}
            placeholder="Nguyễn Văn A"
            className="mt-1 w-full rounded-xl border-2 border-ink bg-card px-4 py-2.5 text-lg outline-none focus:ring-4 focus:ring-bleu/30"
          />
        </label>
        <button type="button" className="btn btn-primary mt-4" onClick={() => window.print()}>
          <Printer size={18} /> In / lưu PDF
        </button>
      </div>

      <article className="cert-print mt-8 rounded-3xl border-[3px] border-ink bg-card p-8 text-center shadow-[0_6px_0_0_var(--ink)] sm:p-12 print:mt-0 print:shadow-none">
        <div className="mx-auto rounded-2xl border-2 border-dashed border-ink/40 p-6 sm:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-ink-soft">Mạnh Khôi · Học tiếng Pháp</p>
          <h1 className="font-display mt-4 text-3xl font-extrabold sm:text-5xl">Chứng nhận hoàn thành</h1>
          <p className="font-hand mt-1 text-xl text-ink-soft">Attestation de réussite</p>
          <p className="mt-8 text-ink-soft">Chứng nhận</p>
          <p className="font-display mt-1 min-h-[1.5em] border-b-2 border-ink/30 pb-1 text-3xl font-extrabold sm:text-4xl">{name || "…"}</p>
          <p className="mt-6">
            đã hoàn thành lộ trình và đạt bài kiểm tra cuối cấp
            <span className="font-display mx-2 inline-block rounded-xl border-2 border-ink bg-beurre px-3 py-0.5 text-2xl font-extrabold">{L}</span>
            với kết quả <strong>{rec.best}%</strong>.
          </p>
          <ul className="mx-auto mt-6 max-w-lg space-y-1 text-left text-sm">
            {canDo.slice(0, 4).map((c) => (
              <li key={c}>✓ {c}</li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-ink-soft">Ngày {date}</p>
          <p className="mt-4 text-xs text-ink-soft">
            Chứng nhận học tập trên website, không thay thế văn bằng DELF/DALF hay chứng chỉ TCF chính thức.
          </p>
        </div>
      </article>
    </div>
  );
}
