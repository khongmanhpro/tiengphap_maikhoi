import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mic } from "lucide-react";
import { getPronunciation } from "@/lib/content";
import { PronScore } from "@/components/pronunciation/PronScore";
import { plainText } from "@/lib/audio/hash";

export const metadata: Metadata = {
  title: "Luyện phát âm tiếng Pháp cho người Việt",
  description: "Luyện các âm tiếng Pháp khó với người Việt: u/ou, âm r, âm mũi, é/è, phụ âm cuối câm và nối âm — có chấm điểm bằng giọng nói.",
  alternates: { canonical: "/phat-am" },
};

const COLORS = ["bg-bleu-soft", "bg-rouge-soft", "bg-beurre-soft", "bg-menthe-soft"];

export default function PronunciationPage() {
  const { topics } = getPronunciation();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-start gap-4">
        <span className="hidden h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-ink bg-menthe text-white shadow-[3px_3px_0_0_var(--ink)] sm:flex">
          <Mic size={30} />
        </span>
        <div>
          <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Luyện phát âm</h1>
          <p className="mt-2 max-w-2xl text-lg text-ink-soft">
            Những âm người Việt hay đọc sai nhất. Nghe mẫu, so sánh cặp âm gần giống nhau, rồi bấm micro để máy chấm điểm.
          </p>
        </div>
      </div>
      <p className="mt-4 text-sm text-ink-soft">💡 Chấm điểm giọng nói chạy tốt nhất trên Chrome, Edge hoặc Safari và cần cho phép dùng micro.</p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((t, i) => (
          <Link
            key={t.slug}
            href={`/phat-am/${t.slug}`}
            className={`sticker group flex flex-col ${COLORS[i % COLORS.length]} p-6 transition hover:-translate-y-1 ${i % 2 ? "rotate-1" : "-rotate-1"} hover:rotate-0`}
          >
            <span className="font-display text-4xl font-extrabold">{t.sound}</span>
            <h2 className="font-display mt-3 text-xl font-extrabold">{t.title}</h2>
            <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink-soft">{plainText(t.explain[0])}</p>
            <div className="mt-4 flex items-center justify-between">
              <PronScore slug={t.slug} />
              <ArrowRight className="transition group-hover:translate-x-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
