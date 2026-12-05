import type { Metadata } from "next";
import { FlashcardReview } from "@/components/srs/FlashcardReview";

export const metadata: Metadata = {
  title: "Ôn tập flashcard tiếng Pháp",
  description: "Ôn từ vựng tiếng Pháp bằng flashcard lặp lại ngắt quãng (FSRS) — ôn đúng lúc bạn sắp quên.",
  alternates: { canonical: "/on-tap" },
};

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold">Ôn tập</h1>
      <p className="mt-1 text-ink-soft">Từ vựng của mọi bài bạn đã học. Thuật toán FSRS tự tính ngày ôn tiếp theo cho từng thẻ.</p>
      <div className="mt-8">
        <FlashcardReview />
      </div>
    </div>
  );
}
