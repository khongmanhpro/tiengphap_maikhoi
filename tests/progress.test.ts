import { describe, expect, it } from "vitest";
import { mergeProgress, openMistakes } from "@/lib/progress/store";
import { EMPTY_PROGRESS, type ProgressState } from "@/lib/progress/types";
import { delfVerdict, roundHalf, tcfLevel, tcfProductionLevel, tcfScore } from "@/lib/exam/score";

const base = (over: Partial<ProgressState>): ProgressState => ({ ...EMPTY_PROGRESS, ...over });

describe("mergeProgress", () => {
  it("cộng XP theo thiết bị, không đếm trùng", () => {
    const a = base({ deviceXp: { d1: { "2026-12-01": 30 } }, updatedAt: "2026-12-01T00:00:00Z" });
    const b = base({ deviceXp: { d1: { "2026-12-01": 20 }, d2: { "2026-12-01": 15 } }, updatedAt: "2026-12-02T00:00:00Z" });
    const m = mergeProgress(a, b);
    expect(m.xp).toBe(45);
  });
  it("giữ điểm bài học cao nhất", () => {
    const a = base({ lessons: { "a1/chao-hoi": { best: 80, attempts: 2, completedAt: "2026-12-01" } } });
    const b = base({ lessons: { "a1/chao-hoi": { best: 60, attempts: 3, completedAt: "2026-12-03" } } });
    expect(mergeProgress(a, b).lessons["a1/chao-hoi"]).toEqual({ best: 80, attempts: 3, completedAt: "2026-12-03" });
  });
  it("gộp điểm bài viết/nói theo từng nguồn", () => {
    const a = base({ productions: { t: { self: 12, total: 20, attempts: 1, at: "2026-12-01" } } });
    const b = base({ productions: { t: { ai: 14, total: 20, attempts: 0, at: "2026-12-02" } } });
    expect(mergeProgress(a, b).productions.t).toMatchObject({ self: 12, ai: 14, attempts: 1, at: "2026-12-02" });
  });
  it("sổ lỗi sai lấy bản mới hơn — câu đã sửa xong trên máy khác không quay lại", () => {
    const a = base({ mistakes: { "a1/x#1": { at: "2026-12-01T00:00:00Z", wins: 0 } } });
    const b = base({ mistakes: { "a1/x#1": { at: "2026-12-05T00:00:00Z", wins: 2, done: true } } });
    const m = mergeProgress(a, b);
    expect(m.mistakes["a1/x#1"].done).toBe(true);
    expect(openMistakes(m)).toHaveLength(0);
  });
  it("kiểm tra cuối cấp: đạt ở một máy là đạt", () => {
    const a = base({ levelTests: { a1: { best: 75, passed: true, at: "2026-12-01" } } });
    const b = base({ levelTests: { a1: { best: 60, passed: false, at: "2026-12-04" } } });
    expect(mergeProgress(a, b).levelTests.a1).toEqual({ best: 75, passed: true, at: "2026-12-04" });
  });
  it("đọc được dữ liệu cũ thiếu trường mới", () => {
    const legacy = { ...EMPTY_PROGRESS } as Partial<ProgressState>;
    delete legacy.mistakes;
    delete legacy.levelTests;
    delete legacy.productions;
    const m = mergeProgress(legacy as ProgressState, EMPTY_PROGRESS);
    expect(m.mistakes).toEqual({});
    expect(m.levelTests).toEqual({});
  });
});

describe("quy đổi điểm thi", () => {
  it("TCF 100–699", () => {
    expect(tcfScore(0)).toBe(100);
    expect(tcfScore(100)).toBe(699);
    expect(tcfLevel(350)).toBe("B1");
    expect(tcfLevel(699)).toBe("C2");
    expect(tcfProductionLevel(12)).toBe("B2");
  });
  it("DELF đạt khi ≥ 50 và không kỹ năng nào dưới 5", () => {
    expect(delfVerdict([15, 15, 15, 5]).pass).toBe(true);
    expect(delfVerdict([25, 25, 25, 4.5]).pass).toBe(false);
    expect(delfVerdict([12, 12, 12, 12]).pass).toBe(false);
  });
  it("làm tròn 0,5", () => {
    expect(roundHalf(12.3)).toBe(12.5);
    expect(roundHalf(12.2)).toBe(12);
  });
});

describe("thẻ Việt → Pháp", () => {
  const card = (state: number, due: string, last?: string) => ({ due, stability: 1, difficulty: 5, elapsed_days: 0, scheduled_days: 1, learning_steps: 0, reps: 1, lapses: 0, state, last_review: last });
  it("chỉ mở khi đã thuộc chiều Pháp → Việt", async () => {
    const { dueReverse } = await import("@/lib/progress/store");
    const s = base({
      srs: {
        a: { id: "a", fr: "maison", vi: "nhà", card: card(2, "2099-01-01T00:00:00Z") },
        b: { id: "b", fr: "chat", vi: "mèo", card: card(1, "2020-01-01T00:00:00Z") },
      },
    });
    expect(dueReverse(s).map((i) => i.id)).toEqual(["a"]);
  });
  it("gộp hai chiều độc lập khi đồng bộ", () => {
    const a = base({ srs: { a: { id: "a", fr: "maison", vi: "nhà", card: card(2, "2026-12-10", "2026-12-05"), rev: card(1, "2026-12-03", "2026-12-02") } } });
    const b = base({ srs: { a: { id: "a", fr: "maison", vi: "nhà", card: card(2, "2026-12-09", "2026-12-01"), rev: card(2, "2026-12-20", "2026-12-06") } } });
    const m = mergeProgress(a, b).srs.a;
    expect(m.card.last_review).toBe("2026-12-05");
    expect(m.rev?.last_review).toBe("2026-12-06");
  });
});
