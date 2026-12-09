import type { Metadata } from "next";
import Link from "next/link";
import { LEVELS } from "@/lib/content/schema";
import { getGrammarIndex, getSyllabus } from "@/lib/content";
import { LEVEL_LABEL } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ngữ pháp tiếng Pháp A1 → B2 giải thích bằng tiếng Việt",
  description: "Tra cứu toàn bộ điểm ngữ pháp tiếng Pháp từ A1 đến B2: giải thích tiếng Việt, bảng chia có loa, ví dụ và mẹo cho người Việt.",
  alternates: { canonical: "/ngu-phap" },
};

export default function GrammarIndexPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Ngữ pháp A1 → B2</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft">
        Mọi điểm ngữ pháp trong lộ trình, xếp theo cấp độ. Bấm vào một mục để xem giải thích, bảng có loa và ví dụ — hoặc mở bài học để luyện tập.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {LEVELS.map((lv) => {
          const items = getGrammarIndex(lv);
          if (!items.length) return null;
          return (
            <section key={lv} className="sticker bg-card p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold">
                  {LEVEL_LABEL[lv]} <span className="font-hand text-lg font-normal text-ink-soft">· {getSyllabus(lv).subtitle}</span>
                </h2>
                <Link href={`/ngu-phap/${lv}`} className="shrink-0 text-sm font-semibold text-bleu hover:underline">
                  Xem tất cả →
                </Link>
              </div>
              <ol className="mt-4 space-y-1.5">
                {items.map((it) => (
                  <li key={it.anchor}>
                    <Link href={`/ngu-phap/${lv}#${it.anchor}`} className="group flex gap-2 hover:text-bleu">
                      <span className="text-ink-soft">•</span>
                      <span className="group-hover:underline">{it.section.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
