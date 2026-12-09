export type StoredCard = {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review?: string;
};

export type SrsItem = {
  id: string;
  fr: string;
  vi: string;
  ipa?: string;
  source?: string;
  card: StoredCard;
};

export type ProgressState = {
  version: 1;
  lessons: Record<string, { best: number; attempts: number; completedAt: string }>;
  /** Tổng XP — luôn được tính lại từ deviceXp */
  xp: number;
  /** XP theo ngày (tổng mọi thiết bị) — tính lại từ deviceXp */
  xpByDay: Record<string, number>;
  /** XP theo thiết bị → ngày. Mỗi thiết bị chỉ tăng, nên gộp nhiều máy bằng max không mất XP. */
  deviceXp: Record<string, Record<string, number>>;
  streak: { current: number; longest: number; lastDay: string | null };
  dailyGoal: number;
  badges: Record<string, string>;
  srs: Record<string, SrsItem>;
  /** Tổng lượt ôn — tính lại từ deviceReviews */
  reviews: number;
  deviceReviews: Record<string, number>;
  exams: Record<string, { best: number; total: number; at: string }>;
  pronunciation: Record<string, number>;
  placement?: { level: string; score: number; at: string };
  /** Điểm bài viết / bài nói theo id đề: tự chấm và AI chấm (chỉ lưu điểm, không lưu bài làm) */
  productions: Record<string, ProductionScore>;
  updatedAt: string;
};

export type ProductionScore = {
  /** Điểm tự chấm cao nhất */
  self?: number;
  /** Điểm AI chấm cao nhất (trên phần AI chấm được) */
  ai?: number;
  /** Tổng điểm tối đa của barème */
  total: number;
  attempts: number;
  at: string;
};

export const EMPTY_PROGRESS: ProgressState = {
  version: 1,
  lessons: {},
  xp: 0,
  xpByDay: {},
  deviceXp: {},
  streak: { current: 0, longest: 0, lastDay: null },
  dailyGoal: 50,
  badges: {},
  srs: {},
  reviews: 0,
  deviceReviews: {},
  exams: {},
  pronunciation: {},
  productions: {},
  updatedAt: new Date(0).toISOString(),
};
