import type { Verb } from "@/lib/content/schema";

export const TENSE_INFO: Record<keyof Verb["tenses"], { label: string; vi: string; level: string }> = {
  present: { label: "Présent", vi: "Hiện tại — việc đang xảy ra, thói quen, sự thật", level: "A1" },
  passeCompose: { label: "Passé composé", vi: "Quá khứ — việc đã xong, có mốc thời gian", level: "A2" },
  imparfait: { label: "Imparfait", vi: "Quá khứ — bối cảnh, miêu tả, thói quen trong quá khứ", level: "A2" },
  futur: { label: "Futur simple", vi: "Tương lai — dự định, dự đoán", level: "A2" },
  conditionnel: { label: "Conditionnel présent", vi: "Điều kiện — lời đề nghị lịch sự, giả định", level: "B1" },
  subjonctif: { label: "Subjonctif présent", vi: "Bàng thái — sau il faut que, vouloir que, bien que…", level: "B1" },
};

/** Câu đọc cho một dạng chia: chọn một chủ ngữ ("il/elle/on parle" → "il parle"), bỏ dấu giống/số */
export function verbFormSpeech(form: string) {
  if (!/\p{L}/u.test(form) || form.trim() === "—") return "";
  return form
    .replace(/\b(qu')?(ils?)\/elles?(\/on)?/g, "$1$2")
    .replace(/\((?:e|s|es)\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
