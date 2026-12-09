import { describe, expect, it } from "vitest";
import { countWords, fold, gradeText, normalize, verbSlug } from "@/lib/utils";
import { inlineSpeech, splitChip, tableCellSpeech } from "@/lib/audio/hash";
import { speechChunks } from "@/lib/audio/player";
import { verbFormSpeech } from "@/lib/verbs";
import { scoreSpeech } from "@/lib/speech/recognize";

describe("gradeText", () => {
  it("chấp nhận khác hoa thường và dấu câu", () => {
    expect(gradeText("bonjour madame", ["Bonjour, madame !"])).toBe("correct");
  });
  it("phân biệt sai dấu với sai hẳn", () => {
    expect(gradeText("tres bien", ["très bien"])).toBe("accent");
    expect(gradeText("pas mal", ["très bien"])).toBe("wrong");
  });
  it("thống nhất dấu nháy cong", () => {
    expect(gradeText("je m’appelle Linh", ["Je m'appelle Linh."])).toBe("correct");
  });
});

describe("chuẩn hoá & tìm kiếm", () => {
  it("normalize bỏ dấu câu, gộp khoảng trắng", () => {
    expect(normalize("  Ça  va ?  ")).toBe("ça va");
    expect(normalize("Ça va ?", { keepAccents: false })).toBe("ca va");
  });
  it("fold bỏ dấu tiếng Việt và tiếng Pháp", () => {
    expect(fold("Đi chợ & mua sắm")).toBe("di cho & mua sam");
    expect(fold("Être")).toBe("etre");
  });
  it("verbSlug", () => {
    expect(verbSlug("s'appeler")).toBe("s-appeler");
    expect(verbSlug("être")).toBe("etre");
    expect(verbSlug("se lever")).toBe("se-lever");
  });
  it("countWords đếm theo quy ước DELF (bỏ dấu câu đứng riêng)", () => {
    expect(countWords("Salut Paul ! J'habite à Lyon.")).toBe(5);
    expect(countWords("  ")).toBe(0);
  });
});

describe("câu đọc cho loa", () => {
  it("splitChip tách theo dấu | cuối", () => {
    expect(splitChip("un garçon et | une fille|un garçon et une fille")).toEqual({ shown: "un garçon et | une fille", speech: "un garçon et une fille" });
    expect(splitChip("bonjour")).toEqual({ shown: "bonjour" });
  });
  it("inlineSpeech lấy các chip {{…}}", () => {
    expect(inlineSpeech("Nói {{bonjour}} hoặc {{salut|salut !}}.")).toEqual(["bonjour", "salut !"]);
    expect(inlineSpeech(undefined)).toEqual([]);
  });
  it("tableCellSpeech ghép chủ ngữ và nối j'", () => {
    const table = { headers: ["", ""], rows: [["je", "aime"], ["tu", "aimes"], ["il/elle", "aime"]], speak: [1], subject: 0 };
    expect(tableCellSpeech(table, 0, 1)).toBe("j'aime");
    expect(tableCellSpeech(table, 1, 1)).toBe("tu aimes");
  });
  it("tableCellSpeech bỏ (e) và đọc / thành dấu phẩy", () => {
    const table = { headers: [""], rows: [["je suis allé(e) / tu es allé(e)"]], speak: [0] };
    expect(tableCellSpeech(table, 0, 0)).toBe("je suis allé, tu es allé");
  });
  it("speechChunks chia đoạn dài theo dòng và câu", () => {
    const parts = speechChunks("— Bonjour ! Ça va ?\n— Oui. " + "Très bien merci. ".repeat(20));
    expect(parts[0]).toBe("Bonjour ! Ça va ?");
    expect(parts.every((p) => p.length <= 200)).toBe(true);
    expect(parts.join(" ")).not.toContain("—");
  });
  it("verbFormSpeech chọn một chủ ngữ", () => {
    expect(verbFormSpeech("il/elle/on parle")).toBe("il parle");
    expect(verbFormSpeech("qu'ils/elles parlent")).toBe("qu'ils parlent");
    expect(verbFormSpeech("vous êtes allé(e)(s)")).toBe("vous êtes allé");
    expect(verbFormSpeech("—")).toBe("");
  });
});

describe("chấm phát âm", () => {
  it("đúng hết khi nói khớp", () => {
    expect(scoreSpeech("Je m'appelle Linh.", "je m'appelle linh").accuracy).toBe(100);
  });
  it("chấp nhận lệch một ký tự ở từ dài", () => {
    expect(scoreSpeech("bonjour madame", "bonjour madam").accuracy).toBe(100);
  });
  it("đánh dấu từ thiếu", () => {
    const r = scoreSpeech("Je voudrais un café", "je voudrais café");
    expect(r.accuracy).toBeLessThan(100);
    expect(r.words.find((w) => w.word === "un")?.ok).toBe(false);
  });
});
