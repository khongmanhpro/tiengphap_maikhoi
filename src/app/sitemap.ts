import type { MetadataRoute } from "next";
import { getAllLessons, getExams, getGuides, getPronunciation } from "@/lib/content";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string, priority = 0.6): MetadataRoute.Sitemap[number] => ({ url: `${SITE.url}${p}`, changeFrequency: "weekly", priority });
  return [
    u("/", 1),
    u("/lo-trinh", 0.9),
    u("/kiem-tra-dau-vao", 0.8),
    u("/phat-am", 0.8),
    u("/luyen-thi", 0.8),
    u("/cam-nang", 0.8),
    u("/on-tap", 0.4),
    ...getAllLessons().map((l) => u(`/bai-hoc/${l.level}/${l.slug}`, 0.7)),
    ...getPronunciation().topics.map((t) => u(`/phat-am/${t.slug}`)),
    ...getExams().map((e) => u(`/luyen-thi/${e.slug}`)),
    ...getGuides().map((g) => u(`/cam-nang/${g.slug}`, 0.7)),
  ];
}
