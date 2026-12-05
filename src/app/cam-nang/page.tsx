import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getGuides } from "@/lib/content";

export const metadata: Metadata = {
  title: "Cẩm nang du học Pháp",
  description: "Hướng dẫn du học Pháp cho người Việt: chọn chứng chỉ TCF/DELF, quy trình Campus France, visa sinh viên, nhà ở, CAF, bảo hiểm và tiếng Pháp sinh tồn.",
  alternates: { canonical: "/cam-nang" },
};

const TILTS = ["-rotate-1", "rotate-1", "rotate-0", "-rotate-2", "rotate-2"];
const COLORS = ["bg-bleu-soft", "bg-beurre-soft", "bg-rouge-soft", "bg-menthe-soft", "bg-card"];

export default function GuidesPage() {
  const guides = getGuides();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Cẩm nang du học Pháp</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft">Từ lúc chọn chứng chỉ đến ngày đầu tiên ở Pháp. Đọc theo thứ tự để không bỏ sót bước nào.</p>
      <p className="mt-3 rounded-xl border-2 border-dashed border-ink/30 p-3 text-sm text-ink-soft">
        ⚠️ Thủ tục và lệ phí có thể thay đổi hằng năm. Luôn đối chiếu với nguồn chính thức (Campus France Việt Nam, France-Visas) trước khi nộp hồ sơ.
      </p>
      <ol className="mt-10 grid gap-6 sm:grid-cols-2">
        {guides.map((g, i) => (
          <li key={g.slug}>
            <Link href={`/cam-nang/${g.slug}`} className={`sticker group flex h-full gap-4 ${COLORS[i % 5]} ${TILTS[i % 5]} p-6 transition hover:-translate-y-1 hover:rotate-0`}>
              <span className="text-4xl">{g.emoji}</span>
              <div className="flex-1">
                <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Bước {i + 1}</div>
                <h2 className="font-display text-xl font-extrabold leading-tight">{g.title}</h2>
                <p className="mt-1 text-sm text-ink-soft">{g.description}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-bleu">
                  Đọc <ArrowRight size={15} className="transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
