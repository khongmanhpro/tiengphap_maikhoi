import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Chuẩn hoá câu để so sánh: thường hoá, gộp khoảng trắng, bỏ dấu câu, thống nhất dấu nháy. */
export function normalize(s: string, { keepAccents = true } = {}) {
  let t = s
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[«»"“”.,!?;:…()\-–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!keepAccents) t = t.normalize("NFD").replace(/[̀-ͯ]/g, "");
  return t;
}

export function levenshtein(a: string, b: string) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Kết quả chấm câu gõ lại: đúng / sai dấu / sai */
export function gradeText(input: string, accepted: string[]): "correct" | "accent" | "wrong" {
  const a = normalize(input);
  if (accepted.some((x) => normalize(x) === a)) return "correct";
  const b = normalize(input, { keepAccents: false });
  if (accepted.some((x) => normalize(x, { keepAccents: false }) === b)) return "accent";
  return "wrong";
}

/** Xáo trộn có hạt giống (ổn định giữa server và client). */
export function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed || 1;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function hashString(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Ngày địa phương dạng YYYY-MM-DD */
export function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const LEVEL_LABEL: Record<string, string> = { a1: "A1", a2: "A2", b1: "B1", b2: "B2" };
export const LEVEL_COLOR: Record<string, string> = {
  a1: "bg-menthe",
  a2: "bg-bleu",
  b1: "bg-beurre",
  b2: "bg-rouge",
};

/** Đếm từ theo quy ước DELF: mọi nhóm ký tự nằm giữa hai khoảng trắng là một từ */
export function countWords(s: string) {
  return s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Bỏ dấu tiếng Việt / tiếng Pháp và thường hoá — để tìm kiếm không cần gõ dấu */
export function fold(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[’‘`´]/g, "'");
}

/** Đường dẫn cho động từ: "s'appeler" → "s-appeler", "être" → "etre" */
export function verbSlug(inf: string) {
  return fold(inf)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
