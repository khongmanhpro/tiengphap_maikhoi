import type { ProgressState } from "./types";

export type Badge = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  test: (s: ProgressState) => boolean;
};

export const BADGES: Badge[] = [
  { id: "premier-pas", name: "Premier pas", emoji: "👣", description: "Hoàn thành bài học đầu tiên", test: (s) => Object.keys(s.lessons).length >= 1 },
  { id: "cinq-lecons", name: "Chăm chỉ", emoji: "📚", description: "Hoàn thành 5 bài học", test: (s) => Object.keys(s.lessons).length >= 5 },
  { id: "parfait", name: "Parfait !", emoji: "💯", description: "Đạt 100% một bài học", test: (s) => Object.values(s.lessons).some((l) => l.best >= 100) },
  { id: "streak-3", name: "Lửa nhỏ", emoji: "🔥", description: "Học 3 ngày liên tiếp", test: (s) => s.streak.longest >= 3 },
  { id: "streak-7", name: "Một tuần bền bỉ", emoji: "🗼", description: "Học 7 ngày liên tiếp", test: (s) => s.streak.longest >= 7 },
  { id: "streak-30", name: "Tháng không nghỉ", emoji: "🥐", description: "Học 30 ngày liên tiếp", test: (s) => s.streak.longest >= 30 },
  { id: "xp-100", name: "100 XP", emoji: "⭐", description: "Tích luỹ 100 XP", test: (s) => s.xp >= 100 },
  { id: "xp-1000", name: "1000 XP", emoji: "🌟", description: "Tích luỹ 1000 XP", test: (s) => s.xp >= 1000 },
  { id: "memoire", name: "Trí nhớ tốt", emoji: "🧠", description: "Ôn 50 thẻ flashcard", test: (s) => s.reviews >= 50 },
  { id: "examen", name: "Thí sinh", emoji: "📝", description: "Làm xong một đề luyện thi", test: (s) => Object.keys(s.exams).length >= 1 },
  { id: "accent", name: "Giọng Pháp", emoji: "🎙️", description: "Đạt 80% ở một bài luyện phát âm", test: (s) => Object.values(s.pronunciation).some((v) => v >= 80) },
  ...(["a1", "a2", "b1", "b2"] as const).map((lv) => ({
    id: `chung-nhan-${lv}`,
    name: `Hoàn thành ${lv.toUpperCase()}`,
    emoji: { a1: "🥉", a2: "🥈", b1: "🥇", b2: "🏆" }[lv],
    description: `Đạt bài kiểm tra cuối cấp ${lv.toUpperCase()}`,
    test: (s: ProgressState) => Boolean(s.levelTests?.[lv]?.passed),
  })),
  { id: "sua-loi", name: "Sửa sai", emoji: "🩹", description: "Sửa xong 10 câu trong sổ lỗi sai", test: (s) => Object.values(s.mistakes ?? {}).filter((m) => m.done).length >= 10 },
  { id: "placement", name: "Biết mình ở đâu", emoji: "🧭", description: "Làm bài kiểm tra đầu vào", test: (s) => Boolean(s.placement) },
];
