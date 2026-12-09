import type { Metadata } from "next";
import { getLevelOutline, getPlacement } from "@/lib/content";
import { LEVELS } from "@/lib/content/schema";
import { PlacementTest } from "@/components/placement/PlacementTest";

export const metadata: Metadata = {
  title: "Kiểm tra trình độ tiếng Pháp miễn phí",
  description: "Bài kiểm tra xếp lớp tiếng Pháp 32 câu có phần nghe (A1–B2), khoảng 10 phút, gợi ý bạn nên bắt đầu học từ đâu.",
  alternates: { canonical: "/kiem-tra-dau-vao" },
};

export default function PlacementPage() {
  const { questions } = getPlacement();
  const firstLessons = Object.fromEntries(
    LEVELS.flatMap((lv) => {
      const l = getLevelOutline(lv).units.flatMap((u) => u.lessons).find((x) => x.available);
      return l ? [[lv, { href: `/bai-hoc/${lv}/${l.slug}`, title: l.title }]] : [];
    }),
  );
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <PlacementTest questions={questions} firstLessons={firstLessons} />
    </div>
  );
}
