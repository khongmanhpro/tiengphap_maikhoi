/** Kết quả AI chấm bài viết / bài nói — dùng chung giữa API và giao diện */
export type GradeResult = {
  criteria: { id: string; label: string; max: number; score: number; comment: string }[];
  /** Tiêu chí AI không chấm (vd. phát âm) — người học tự chấm */
  selfOnly: { id: string; label: string; max: number }[];
  /** Tổng điểm AI trên phần AI chấm được */
  score: number;
  /** Điểm tối đa của phần AI chấm được */
  max: number;
  /** Điểm tối đa của cả barème */
  rubricMax: number;
  estimatedLevel: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  corrections: { original: string; corrected: string; explanation: string }[];
  improvedVersion: string;
};

export type GradeRequest = { taskId: string; text: string };

/** Giới hạn độ dài bài gửi lên (ký tự) */
export const GRADE_MAX_CHARS = 6000;
export const GRADE_MIN_CHARS = 40;
