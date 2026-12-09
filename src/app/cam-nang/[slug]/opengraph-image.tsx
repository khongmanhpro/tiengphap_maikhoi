import { ogImage, OG_SIZE } from "@/lib/og";
import { getGuide, getGuides } from "@/lib/content";

export const alt = "Cẩm nang du học Pháp";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return getGuides().map((g) => ({ slug: g.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const g = getGuide((await params).slug);
  return ogImage({ eyebrow: "Cẩm nang du học", title: g?.title ?? "Cẩm nang", accent: "guide" });
}
