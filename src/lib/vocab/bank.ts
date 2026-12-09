import "server-only";
import { getLessons, getSyllabus } from "@/lib/content";
import { LEVELS, type Vocab } from "@/lib/content/schema";
import { srsId, type Deck, type VocabBank, type Word } from "./words";

let cache: VocabBank | null = null;

/**
 * Ngân hàng từ của cả site, chia thành bộ theo chủ đề (mỗi bài một bộ, từ mở rộng mỗi unit một bộ),
 * xếp theo lộ trình. Học theo chủ đề thay vì theo nhóm từ đồng nghĩa để tránh nhiễu (Tinkham 1993, 1997).
 */
export function getVocabBank(): VocabBank {
  if (cache) return cache;
  const words: Record<string, Word> = {};
  const decks: Deck[] = [];
  const put = (v: Vocab, level: string) => {
    const id = srsId(v.fr);
    words[id] ??= { id, fr: v.fr, vi: v.vi, ipa: v.ipa, gender: v.gender, pos: v.pos, ex: v.example, level };
    return id;
  };
  for (const level of LEVELS) {
    const lessons = new Map(getLessons(level).map((l) => [l.slug, l]));
    for (const u of getSyllabus(level).units) {
      for (const o of u.lessons) {
        const l = lessons.get(o.slug);
        if (!l?.vocab.length) continue;
        decks.push({ id: `${level}/${l.slug}`, level, title: l.title, titleFr: l.titleFr, kind: "bai", words: [...new Set(l.vocab.map((v) => put(v, level)))] });
      }
      if (u.extraVocab?.length)
        decks.push({
          id: `${level}/mo-rong-${u.slug}`,
          level,
          title: `${u.title} — từ mở rộng`,
          titleFr: u.titleFr,
          kind: "mo-rong",
          words: [...new Set(u.extraVocab.map((v) => put(v, level)))],
        });
    }
  }
  cache = { decks, words };
  return cache;
}
