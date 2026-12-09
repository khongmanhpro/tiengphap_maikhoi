import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LEVELS } from "@/lib/content/schema";
import { getSyllabus } from "@/lib/content";
import { getVocabBank } from "@/lib/vocab/bank";
import { DeckBoard, VocabOverview, type HubDeck } from "@/components/vocab/VocabHub";
import { LEVEL_COLOR, LEVEL_LABEL } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Học từ vựng tiếng Pháp thông minh A1 → B2",
  description:
    "Học hơn 1.100 từ vựng tiếng Pháp theo chủ đề bằng các kỹ thuật đã được nghiên cứu: đoán trước, gợi nhớ chủ động, lặp lại ngắt quãng FSRS, mẹo nhớ từ khoá, luyện giống le/la — có phát âm và ví dụ.",
  alternates: { canonical: "/tu-vung" },
};

/** Các kỹ thuật được áp dụng, kèm nghiên cứu gốc */
const METHODS = [
  {
    icon: "🎯",
    name: "Đoán trước khi học",
    how: "Mỗi từ mới, bạn đoán nghĩa trước khi được dạy. Đoán sai vẫn khiến não chú ý hơn tới đáp án và nhớ lâu hơn so với chỉ đọc.",
    ref: "Kornell, Hays & Bjork (2009); Richland, Kornell & Kao (2009)",
  },
  {
    icon: "🔁",
    name: "Gợi nhớ chủ động",
    how: "Thay vì đọc đi đọc lại, bạn phải tự lấy từ ra khỏi trí nhớ: chọn nghĩa, nhận ra qua âm thanh, điền vào câu, rồi tự viết ra. Mỗi lần nhớ lại là một lần củng cố.",
    ref: "Roediger & Karpicke (2006); Karpicke & Roediger (2008)",
  },
  {
    icon: "📅",
    name: "Lặp lại ngắt quãng",
    how: "Từ đã học vào lịch ôn FSRS: mỗi từ được hẹn ôn đúng lúc bạn sắp quên, khoảng cách giãn dần từ vài phút đến vài tháng.",
    ref: "Ebbinghaus (1885); Cepeda và cộng sự (2006)",
  },
  {
    icon: "🪜",
    name: "Từ nhận biết đến sản sinh",
    how: "Biết nghĩa khi nhìn thấy chưa đủ để dùng. Mỗi từ đi qua 4 bậc khó dần, bậc cuối là tự viết ra — điều cần cho bài thi viết và nói.",
    ref: "Nation (2001), Learning Vocabulary in Another Language",
  },
  {
    icon: "🔀",
    name: "Xen kẽ và sai thì gặp lại sớm",
    how: "Các từ được trộn lẫn với nhau và với từ cũ. Trả lời đúng thì lần sau gặp lại xa hơn; sai thì lùi một bậc và quay lại sau 2 lượt.",
    ref: "Landauer & Bjork (1978) — gợi nhớ với khoảng cách mở rộng",
  },
  {
    icon: "🎧",
    name: "Mã hoá kép: âm thanh, chữ, màu",
    how: "Mỗi từ có giọng đọc bản xứ, phiên âm, câu ví dụ thật và màu giống cố định (xanh = le, đỏ = la). Nhiều đường vào trí nhớ thì dễ gọi ra hơn.",
    ref: "Paivio (1986), thuyết mã hoá kép",
  },
  {
    icon: "💡",
    name: "Mẹo nhớ từ khoá",
    how: "Tìm một từ tiếng Việt nghe giống từ tiếng Pháp rồi tạo một hình ảnh nối với nghĩa. AI gợi ý, nhưng mẹo bạn tự nghĩ ra thường bám lâu nhất.",
    ref: "Atkinson & Raugh (1975); Desrochers và cộng sự (1989) cho giống danh từ",
  },
  {
    icon: "🗂️",
    name: "Học theo chủ đề, nhóm nhỏ",
    how: "Mỗi lượt chỉ 6 từ mới, cùng một chủ đề (đi chợ, nhà ở…) chứ không gom các từ cùng nghĩa — học chung các từ quá giống nhau dễ gây nhầm lẫn.",
    ref: "Tinkham (1993, 1997); Waring (1997)",
  },
];

export default function VocabHubPage() {
  const bank = getVocabBank();
  const decks: HubDeck[] = bank.decks.map((d) => ({ id: d.id, level: d.level, title: d.title, titleFr: d.titleFr, kind: d.kind, words: d.words }));
  const totalWords = Object.keys(bank.words).length;
  const perLevel = Object.fromEntries(LEVELS.map((lv) => [lv, Object.values(bank.words).filter((w) => w.level === lv).length]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Từ vựng</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft">
        {totalWords.toLocaleString("vi-VN")} từ theo chủ đề từ A1 đến B2. Mỗi lượt 5 phút, áp dụng những kỹ thuật ghi nhớ đã được các nhà nghiên cứu ngôn ngữ và tâm lý học chứng minh.
      </p>

      <div className="mt-8">
        <VocabOverview decks={decks} totalWords={totalWords} />
      </div>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Chọn bộ từ</h2>
        <p className="mt-1 text-ink-soft">Mỗi bài học là một bộ; thêm các bộ từ mở rộng theo chủ đề để đủ vốn từ cho kỳ thi.</p>
        <div className="mt-5">
          <DeckBoard decks={decks} />
        </div>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Vì sao cách học này hiệu quả?</h2>
        <p className="mt-1 max-w-2xl text-ink-soft">Mỗi bước trong lượt học đều dựa trên một kết quả nghiên cứu về trí nhớ và học ngoại ngữ.</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {METHODS.map((m) => (
            <li key={m.name} className="sticker-sm flex flex-col bg-card p-5">
              <span className="text-3xl">{m.icon}</span>
              <h3 className="font-display mt-2 text-lg font-extrabold">{m.name}</h3>
              <p className="mt-1 text-[15px] text-ink-soft">{m.how}</p>
              <p className="mt-auto pt-3 text-xs italic text-ink-soft/80">{m.ref}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Tra danh sách từ</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {LEVELS.map((lv) => (
            <li key={lv}>
              <Link href={`/tu-vung/${lv}`} className="sticker-sm group flex items-center gap-4 bg-card p-5 transition hover:-translate-y-0.5">
                <span className={`font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-ink text-xl font-extrabold ${LEVEL_COLOR[lv]}`}>
                  {LEVEL_LABEL[lv]}
                </span>
                <span className="flex-1">
                  <span className="font-display block text-lg font-extrabold">{getSyllabus(lv).subtitle}</span>
                  <span className="text-sm text-ink-soft">{perLevel[lv]} từ · phiên âm, ví dụ, loa</span>
                </span>
                <ArrowRight className="transition group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
