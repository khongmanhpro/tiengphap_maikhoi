import { ogImage, OG_SIZE } from "@/lib/og";
import { getExam, getExams } from "@/lib/content";

export const alt = "Đề luyện thi TCF / DELF";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getExams().map((e) => ({ slug: e.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const e = getExam((await params).slug);
  return ogImage({ eyebrow: `Đề luyện ${e?.exam.toUpperCase() ?? ""} ${e?.level ?? ""}`, title: e?.title ?? "Đề luyện thi", subtitle: e ? `${e.minutes} phút · chấm điểm và giải thích tiếng Việt` : undefined, accent: e?.exam });
}
