/** Kiểu dữ liệu & hàm thuần cho phần học từ vựng — dùng được cả server lẫn trình duyệt */
import { normalize } from "@/lib/utils";

/** Khoá thẻ flashcard của một từ/câu */
export function srsId(fr: string) {
  return fr.trim().toLowerCase();
}

export type Word = {
  /** = srsId(fr): khoá chung với bộ flashcard */
  id: string;
  fr: string;
  vi: string;
  ipa?: string;
  gender?: "m" | "f";
  pos?: string;
  ex?: { fr: string; vi: string };
  level: string;
};

export type Deck = {
  id: string;
  level: string;
  title: string;
  titleFr?: string;
  kind: "bai" | "mo-rong";
  words: string[];
};

export type VocabBank = { decks: Deck[]; words: Record<string, Word> };

/** Nghĩa gọn cho câu hỏi: bỏ ghi chú trong ngoặc (thường là gợi ý phát âm, dễ lộ đáp án) */
export function shortVi(vi: string) {
  const s = vi.replace(/\s*\([^)]*\)/g, "").trim();
  return s || vi;
}

const ARTICLE = /^(le|la|les|un|une|des)\s+|^l['’]\s*/i;

/** Danh từ không kèm mạo từ */
export function bareNoun(fr: string) {
  return fr.replace(ARTICLE, "").trim();
}

export function hasArticle(fr: string) {
  return ARTICLE.test(fr.trim());
}

const VOWEL = /^[aeiouyàâäéèêëîïôöûùü]/i;

/** Mạo từ xác định đúng giống; null khi không chắc (bắt đầu bằng h — h câm hay h bật hơi) */
export function definiteArticle(w: Pick<Word, "fr" | "gender" | "pos">): string | null {
  if (w.pos !== "n" || !w.gender) return null;
  const bare = bareNoun(w.fr);
  if (/^h/i.test(bare)) return null;
  if (VOWEL.test(bare)) return "l'";
  return w.gender === "m" ? "le" : "la";
}

/** Dạng hiển thị: danh từ luôn kèm mạo từ (nếu xác định được) để học luôn giống */
export function displayFr(w: Word) {
  if (hasArticle(w.fr)) return w.fr;
  const art = definiteArticle(w);
  if (!art) return w.fr;
  return art === "l'" ? `l'${w.fr}` : `${art} ${w.fr}`;
}

/** Từ có thể luyện giống le/la: danh từ số ít, có ghi giống */
export function genderTrainable(w: Word) {
  return w.pos === "n" && Boolean(w.gender) && !/^(les|des)\s/i.test(w.fr) && !/[/,]/.test(w.fr);
}

/** Các đáp án chấp nhận: "le café", "café", và từng phương án khi có dấu "/" hoặc "," (vd "beau, belle") */
function answers(w: Word) {
  const forms = displayFr(w)
    .split(/\s*[/;]\s*|,\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set(forms.flatMap((f) => [f, bareNoun(f)]))];
}

export type TypedVerdict = "correct" | "accent" | "gender" | "wrong";

/** Chấm câu gõ chiều Việt → Pháp. "gender" = đúng từ nhưng sai mạo từ le/la. */
export function checkWord(input: string, w: Word): TypedVerdict {
  const a = normalize(input);
  if (!a) return "wrong";
  const acc = answers(w);
  const bareIn = normalize(bareNoun(input));
  const typedArticle = hasArticle(input) ? input.trim().split(/\s+|'/)[0].toLowerCase() : null;
  const right = definiteArticle(w);
  const wrongGender =
    typedArticle && right && right !== "l'" && ["le", "la", "un", "une"].includes(typedArticle) &&
    (typedArticle === "le" || typedArticle === "un" ? "le" : "la") !== right;
  if (acc.some((x) => normalize(x) === a) || acc.some((x) => normalize(bareNoun(x)) === bareIn)) {
    return wrongGender ? "gender" : "correct";
  }
  const strip = (s: string) => normalize(s, { keepAccents: false });
  if (acc.some((x) => strip(x) === strip(input) || strip(bareNoun(x)) === strip(bareNoun(input)))) return wrongGender ? "gender" : "accent";
  return "wrong";
}

/** Câu ví dụ có chỗ trống thay cho từ cần học (nếu từ xuất hiện nguyên dạng trong câu) */
export function clozeOf(w: Word): { before: string; after: string; answer: string } | null {
  if (!w.ex) return null;
  const target = bareNoun(w.fr.split(/\s*[/,]\s*/)[0]);
  if (target.length < 2) return null;
  const esc = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(^|[^\\p{L}])(${esc})(?=$|[^\\p{L}])`, "iu").exec(w.ex.fr);
  if (!m) return null;
  const start = m.index + m[1].length;
  return { before: w.ex.fr.slice(0, start), after: w.ex.fr.slice(start + m[2].length), answer: w.ex.fr.slice(start, start + m[2].length) };
}

/* ===== Gợi ý giống theo đuôi từ (Tucker, Lambert & Rigault 1977) ===== */
const ENDINGS: { re: RegExp; g: "m" | "f"; label: string }[] = [
  { re: /(t|s)ion$/, g: "f", label: "-tion / -sion" },
  { re: /té$/, g: "f", label: "-té" },
  { re: /ure$/, g: "f", label: "-ure" },
  { re: /(ette|elle|esse)$/, g: "f", label: "-ette / -elle / -esse" },
  { re: /(ance|ence)$/, g: "f", label: "-ance / -ence" },
  { re: /ade$/, g: "f", label: "-ade" },
  { re: /ie$/, g: "f", label: "-ie" },
  { re: /ise$/, g: "f", label: "-ise" },
  { re: /ée$/, g: "f", label: "-ée" },
  { re: /ment$/, g: "m", label: "-ment" },
  { re: /age$/, g: "m", label: "-age" },
  { re: /isme$/, g: "m", label: "-isme" },
  { re: /eau$/, g: "m", label: "-eau" },
  { re: /(ier|er)$/, g: "m", label: "-ier / -er" },
  { re: /(et|ot)$/, g: "m", label: "-et / -ot" },
  { re: /oir$/, g: "m", label: "-oir" },
  { re: /(ail|eil|euil)$/, g: "m", label: "-ail / -eil" },
  { re: /(phone|scope|gramme)$/, g: "m", label: "-phone / -gramme" },
];

/** Quy tắc đuôi từ áp dụng cho danh từ (nếu có) và từ này có phải ngoại lệ không */
export function genderHint(w: Word): { label: string; g: "m" | "f"; exception: boolean } | null {
  const bare = bareNoun(w.fr).toLowerCase().split(/\s/)[0];
  const r = ENDINGS.find((e) => e.re.test(bare));
  if (!r || !w.gender) return null;
  return { label: r.label, g: r.g, exception: r.g !== w.gender };
}
