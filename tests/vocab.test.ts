import { describe, expect, it } from "vitest";
import { bareNoun, checkWord, clozeOf, definiteArticle, displayFr, genderHint, genderTrainable, srsId, type Word } from "@/lib/vocab/words";

const w = (fr: string, extra: Partial<Word> = {}): Word => ({ id: srsId(fr), fr, vi: "x", level: "a1", ...extra });

describe("mạo từ & hiển thị", () => {
  it("bỏ mạo từ", () => {
    expect(bareNoun("le café")).toBe("café");
    expect(bareNoun("l'école")).toBe("école");
    expect(bareNoun("une pomme")).toBe("pomme");
  });
  it("chọn le / la / l' theo giống, bỏ qua từ bắt đầu bằng h", () => {
    expect(definiteArticle(w("pain", { pos: "n", gender: "m" }))).toBe("le");
    expect(definiteArticle(w("maison", { pos: "n", gender: "f" }))).toBe("la");
    expect(definiteArticle(w("école", { pos: "n", gender: "f" }))).toBe("l'");
    expect(definiteArticle(w("hôtel", { pos: "n", gender: "m" }))).toBeNull();
    expect(definiteArticle(w("manger", { pos: "v" }))).toBeNull();
  });
  it("hiển thị danh từ kèm mạo từ, giữ nguyên nếu đã có", () => {
    expect(displayFr(w("pain", { pos: "n", gender: "m" }))).toBe("le pain");
    expect(displayFr(w("école", { pos: "n", gender: "f" }))).toBe("l'école");
    expect(displayFr(w("la gare", { pos: "n", gender: "f" }))).toBe("la gare");
  });
  it("chỉ luyện giống với danh từ số ít có giống", () => {
    expect(genderTrainable(w("pain", { pos: "n", gender: "m" }))).toBe(true);
    expect(genderTrainable(w("les gens", { pos: "n", gender: "m" }))).toBe(false);
    expect(genderTrainable(w("acteur / actrice", { pos: "n", gender: "m" }))).toBe(false);
    expect(genderTrainable(w("manger", { pos: "v" }))).toBe(false);
  });
});

describe("chấm từ gõ", () => {
  const cafe = w("café", { pos: "n", gender: "m" });
  it("nhận cả có và không có mạo từ", () => {
    expect(checkWord("le café", cafe)).toBe("correct");
    expect(checkWord("café", cafe)).toBe("correct");
    expect(checkWord("  Le Café ", cafe)).toBe("correct");
  });
  it("thiếu dấu → accent, sai giống → gender, sai từ → wrong", () => {
    expect(checkWord("cafe", cafe)).toBe("accent");
    expect(checkWord("la café", cafe)).toBe("gender");
    expect(checkWord("thé", cafe)).toBe("wrong");
    expect(checkWord("", cafe)).toBe("wrong");
  });
  it("chấp nhận từng dạng khi có nhiều phương án", () => {
    const beau = w("beau, belle", { pos: "adj" });
    expect(checkWord("beau", beau)).toBe("correct");
    expect(checkWord("belle", beau)).toBe("correct");
  });
});

describe("câu điền chỗ trống", () => {
  it("đục đúng từ trong câu ví dụ, giữ nguyên chữ hoa", () => {
    const c = clozeOf(w("le pain", { pos: "n", gender: "m", ex: { fr: "Pain et beurre, s'il vous plaît.", vi: "" } }));
    expect(c).toEqual({ before: "", after: " et beurre, s'il vous plaît.", answer: "Pain" });
  });
  it("không đục giữa một từ khác", () => {
    expect(clozeOf(w("an", { ex: { fr: "Il a vingt ans.", vi: "" } }))).toBeNull();
    expect(clozeOf(w("pain", { ex: { fr: "Je mange du pain.", vi: "" } }))?.answer).toBe("pain");
  });
  it("trả null khi không có ví dụ", () => {
    expect(clozeOf(w("pain"))).toBeNull();
  });
});

describe("gợi ý giống theo đuôi từ", () => {
  it("áp quy tắc và đánh dấu ngoại lệ", () => {
    expect(genderHint(w("nation", { pos: "n", gender: "f" }))).toMatchObject({ g: "f", exception: false });
    expect(genderHint(w("fromage", { pos: "n", gender: "m" }))).toMatchObject({ g: "m", exception: false });
    expect(genderHint(w("la plage", { pos: "n", gender: "f" }))).toMatchObject({ g: "m", exception: true });
    expect(genderHint(w("le musée", { pos: "n", gender: "m" }))).toMatchObject({ g: "f", exception: true });
    expect(genderHint(w("table", { pos: "n", gender: "f" }))).toBeNull();
  });
});
