/**
 * Quy đổi điểm đề luyện sang thang của kỳ thi thật — CHỈ LÀ ƯỚC LƯỢNG.
 * Đề tự soạn ngắn hơn đề thật nên kết quả chỉ để định hướng ôn tập.
 */

export const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

/** TCF trắc nghiệm: 100–699 điểm, mỗi 100 điểm là một mức (100–199 A1 … 600–699 C2) */
export function tcfScore(pct: number) {
  return Math.round(100 + (Math.min(100, Math.max(0, pct)) / 100) * 599);
}

export function tcfLevel(score: number) {
  return CEFR[Math.min(5, Math.max(0, Math.floor((score - 100) / 100)))];
}

/** TCF viết / nói: thang 0–20, quy về mức CEFR */
export function tcfProductionLevel(score20: number) {
  if (score20 >= 16) return "C2";
  if (score20 >= 14) return "C1";
  if (score20 >= 10) return "B2";
  if (score20 >= 6) return "B1";
  if (score20 >= 4) return "A2";
  return "A1";
}

/** DELF: mỗi kỹ năng 25 điểm, tổng 100 — đạt khi ≥ 50 và không kỹ năng nào dưới 5 */
export function delfVerdict(skills: number[]) {
  const total = skills.reduce((a, b) => a + b, 0);
  return { total, pass: skills.length === 4 && total >= 50 && skills.every((s) => s >= 5) };
}

export function roundHalf(n: number) {
  return Math.round(n * 2) / 2;
}
