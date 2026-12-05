import type { Metadata } from "next";
import { getPlacement } from "@/lib/content";
import { PlacementTest } from "@/components/placement/PlacementTest";

export const metadata: Metadata = {
  title: "Kiểm tra trình độ tiếng Pháp miễn phí",
  description: "Bài kiểm tra xếp lớp tiếng Pháp 20 câu (A1–B2), khoảng 5 phút, gợi ý bạn nên bắt đầu học từ đâu.",
  alternates: { canonical: "/kiem-tra-dau-vao" },
};

export default function PlacementPage() {
  const { questions } = getPlacement();
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <PlacementTest questions={questions} />
    </div>
  );
}
