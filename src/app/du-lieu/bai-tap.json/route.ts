import { getAllLessons } from "@/lib/content";

export const dynamic = "force-static";

/** Bài tập của mọi bài học (tĩnh, sinh lúc build) — sổ lỗi sai tải về khi cần */
export function GET() {
  const data = Object.fromEntries(getAllLessons().map((l) => [`${l.level}/${l.slug}`, { title: l.title, exercises: l.exercises }]));
  return Response.json(data);
}
