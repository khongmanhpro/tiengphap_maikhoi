import type { Metadata } from "next";
import { ReviewTabs } from "@/components/srs/ReviewTabs";

export const metadata: Metadata = {
  title: "Ôn tập flashcard tiếng Pháp",
  description: "Ôn từ vựng tiếng Pháp bằng flashcard lặp lại ngắt quãng (FSRS) và làm lại các câu đã sai — ôn đúng lúc bạn sắp quên.",
  alternates: { canonical: "/on-tap" },
};

export default function ReviewPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold">Ôn tập</h1>
      <p className="mt-1 text-ink-soft">Flashcard từ vựng của mọi bài bạn đã học (thuật toán FSRS tự tính ngày ôn) và sổ lỗi sai để làm lại những câu bạn từng trả lời sai.</p>
      <div className="mt-8">
        <ReviewTabs />
      </div>
    </div>
  );
}
