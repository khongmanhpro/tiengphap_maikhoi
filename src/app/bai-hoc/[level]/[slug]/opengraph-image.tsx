import { ogImage, OG_SIZE } from "@/lib/og";
import { getAllLessons, getLesson } from "@/lib/content";
import { LevelSchema } from "@/lib/content/schema";

export const alt = "Bài học tiếng Pháp";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllLessons().map((l) => ({ level: l.level, slug: l.slug }));
}

export default async function Image({ params }: { params: Promise<{ level: string; slug: string }> }) {
  const { level, slug } = await params;
  const lv = LevelSchema.parse(level);
  const l = getLesson(lv, slug);
  return ogImage({ eyebrow: `Bài học ${lv.toUpperCase()}`, title: l?.title ?? "Bài học", subtitle: l?.titleFr, accent: lv });
}
