import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { ExamSchema, isQuestionPart, LevelTestSchema } from "@/lib/content/schema";

const root = path.join(__dirname, "..", "content");
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));

describe("đề thi", () => {
  for (const f of fs.readdirSync(path.join(root, "exams")).filter((f) => f.endsWith(".json"))) {
    it(`${f} hợp lệ và mọi đáp án nằm trong các lựa chọn`, () => {
      const exam = ExamSchema.parse(read(`exams/${f}`));
      for (const p of exam.parts.filter(isQuestionPart))
        for (const it of p.items) for (const q of it.questions) expect(q.answer).toBeLessThan(q.options.length);
    });
  }
  it("schema từ chối đáp án ngoài phạm vi", () => {
    const bad = { level: "a1", title: "x", description: "x", minutes: 10, passPct: 70, parts: [{ title: "x", kind: "grammar", instructions: "x", items: [{ questions: [{ prompt: "x", options: ["a", "b"], answer: 2 }] }] }] };
    expect(LevelTestSchema.safeParse(bad).success).toBe(false);
  });
});
