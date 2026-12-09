import { LEVELS } from "@/lib/content/schema";
import { getExams, getGrammarIndex, getGuides, getLessons, getSyllabus, getVerbs } from "@/lib/content";
import { LEVEL_LABEL, verbSlug } from "@/lib/utils";

export const dynamic = "force-static";

/** Một mục tìm kiếm: t = tiêu đề, d = mô tả ngắn, u = đường dẫn, k = loại */
type Entry = { t: string; d: string; u: string; k: "bai" | "ngu-phap" | "tu" | "dong-tu" | "cam-nang" | "de-thi" };

/** Chỉ mục tìm kiếm toàn site, sinh lúc build — ô tìm kiếm tải về khi mở lần đầu */
export function GET() {
  const out: Entry[] = [];
  for (const lv of LEVELS) {
    const L = LEVEL_LABEL[lv];
    for (const l of getLessons(lv)) {
      out.push({ t: l.title, d: `Bài học ${L} · ${l.titleFr}`, u: `/bai-hoc/${lv}/${l.slug}`, k: "bai" });
      for (const v of l.vocab) out.push({ t: v.fr, d: `${v.vi} · từ vựng ${L}`, u: `/tu-vung/${lv}#${l.slug}`, k: "tu" });
    }
    for (const u of getSyllabus(lv).units)
      for (const v of u.extraVocab ?? []) out.push({ t: v.fr, d: `${v.vi} · từ mở rộng ${L}`, u: `/tu-vung/${lv}#mo-rong-${u.slug}`, k: "tu" });
    for (const g of getGrammarIndex(lv)) out.push({ t: g.section.title, d: `Ngữ pháp ${L} · ${g.lesson.title}`, u: `/ngu-phap/${lv}#${g.anchor}`, k: "ngu-phap" });
  }
  for (const v of getVerbs()) out.push({ t: v.inf, d: `Chia động từ · ${v.vi}`, u: `/chia-dong-tu/${verbSlug(v.inf)}`, k: "dong-tu" });
  for (const g of getGuides()) out.push({ t: g.title, d: `Cẩm nang · ${g.description}`, u: `/cam-nang/${g.slug}`, k: "cam-nang" });
  for (const e of getExams()) out.push({ t: e.title, d: `Đề luyện ${e.exam.toUpperCase()} ${e.level}`, u: `/luyen-thi/${e.slug}`, k: "de-thi" });
  // bỏ trùng (cùng từ ở nhiều bài): giữ lần xuất hiện đầu tiên
  const seen = new Set<string>();
  return Response.json(out.filter((e) => (seen.has(e.k + e.t) ? false : (seen.add(e.k + e.t), true))));
}
