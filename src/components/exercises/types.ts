import type { ExerciseOf, Exercise } from "@/lib/content/schema";

export type ExerciseProps<T extends Exercise["type"]> = {
  exercise: ExerciseOf<T>;
  /** Gọi khi người học bấm "Tiếp tục"; correct = trả lời đúng ở lần này; skipped = bỏ qua (không tính điểm) */
  onDone: (correct: boolean, skipped?: boolean) => void;
};
