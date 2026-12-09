import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LEVELS } from "@/lib/content/schema";
import { getLessons, getSyllabus } from "@/lib/content";
import { LEVEL_COLOR, LEVEL_LABEL } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Từ vựng tiếng Pháp theo trình độ A1 → B2",
  description: "Danh sách từ vựng tiếng Pháp theo cấp độ A1, A2, B1, B2 kèm phiên âm, nghĩa tiếng Việt, ví dụ và phát âm — thêm vào flashcard ôn tập chỉ với một chạm.",
  alternates: { canonical: "/tu-vung" },
};

export default function VocabIndexPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Từ vựng theo cấp</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft">Mọi từ trong lộ trình, có loa, phiên âm và ví dụ. Thêm cả nhóm từ vào flashcard để ôn theo FSRS.</p>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2">
        {LEVELS.map((lv) => {
          const lessons = getLessons(lv);
          const words = new Set([...lessons.flatMap((l) => l.vocab.map((v) => v.fr)), ...getSyllabus(lv).units.flatMap((u) => (u.extraVocab ?? []).map((v) => v.fr))]).size;
          return (
            <li key={lv}>
              <Link href={`/tu-vung/${lv}`} className="sticker group flex h-full items-center gap-4 bg-card p-6 transition hover:-translate-y-1">
                <span className={`font-display flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-ink text-2xl font-extrabold ${LEVEL_COLOR[lv]}`}>
                  {LEVEL_LABEL[lv]}
                </span>
                <span className="flex-1">
                  <span className="font-display block text-xl font-extrabold">{getSyllabus(lv).subtitle}</span>
                  <span className="text-sm text-ink-soft">
                    {words} từ · {lessons.length} bài
                  </span>
                </span>
                <ArrowRight className="transition group-hover:translate-x-1" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
