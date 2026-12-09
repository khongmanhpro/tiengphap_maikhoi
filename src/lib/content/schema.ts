import { z } from "zod";

/** Cấp độ CEFR có trong lộ trình */
export const LEVELS = ["a1", "a2", "b1", "b2"] as const;
export const LevelSchema = z.enum(LEVELS);
export type Level = z.infer<typeof LevelSchema>;

/** Một câu tiếng Pháp kèm nghĩa tiếng Việt */
export const PhraseSchema = z.object({
  fr: z.string().min(1),
  vi: z.string().min(1),
});
export type Phrase = z.infer<typeof PhraseSchema>;

export const VocabSchema = z.object({
  fr: z.string().min(1),
  vi: z.string().min(1),
  /** Phiên âm IPA, ví dụ "/bɔ̃.ʒuʁ/" */
  ipa: z.string().optional(),
  /** Giống của danh từ: m = giống đực, f = giống cái */
  gender: z.enum(["m", "f"]).optional(),
  /** Từ loại ngắn gọn: n, v, adj, adv, expr… */
  pos: z.string().optional(),
  example: PhraseSchema.optional(),
});
export type Vocab = z.infer<typeof VocabSchema>;

export const GrammarSectionSchema = z.object({
  type: z.literal("grammar"),
  title: z.string(),
  /** Các đoạn giải thích bằng tiếng Việt. Hỗ trợ **in đậm** đơn giản. */
  body: z.array(z.string()).min(1),
  table: z
    .object({
      headers: z.array(z.string()),
      rows: z.array(z.array(z.string())),
      /** Chỉ số các cột chứa chữ tiếng Pháp — mỗi ô trong cột có nút loa */
      speak: z.array(z.number().int().nonnegative()).optional(),
      /** Câu đọc thay cho nội dung ô (vd. "W" → "double vé"), khoá là nội dung ô */
      say: z.record(z.string(), z.string()).optional(),
      /** Cột chủ ngữ: ô chỉ có một từ (vd. "prends") sẽ được đọc kèm chủ ngữ ("je prends") */
      subject: z.number().int().nonnegative().optional(),
    })
    .optional(),
  examples: z.array(PhraseSchema).optional(),
  /** Mẹo riêng cho người Việt */
  tip: z.string().optional(),
});
export type GrammarSection = z.infer<typeof GrammarSectionSchema>;

export const DialogueSectionSchema = z.object({
  type: z.literal("dialogue"),
  title: z.string(),
  context: z.string().optional(),
  lines: z
    .array(
      z.object({
        speaker: z.string(),
        fr: z.string(),
        vi: z.string(),
      }),
    )
    .min(2),
});
export type DialogueSection = z.infer<typeof DialogueSectionSchema>;

export const SectionSchema = z.discriminatedUnion("type", [GrammarSectionSchema, DialogueSectionSchema]);
export type Section = z.infer<typeof SectionSchema>;

/* ===== Bài tập ===== */
export const McqExerciseSchema = z.object({
  type: z.literal("mcq"),
  prompt: z.string(),
  /** Câu tiếng Pháp phát audio khi hiển thị (tuỳ chọn) */
  audio: z.string().optional(),
  options: z.array(z.string()).min(2).max(5),
  answer: z.number().int().nonnegative(),
  explain: z.string().optional(),
});

export const FillExerciseSchema = z.object({
  type: z.literal("fill"),
  /** Dùng "___" đánh dấu chỗ trống (đúng một chỗ) */
  sentence: z.string().includes("___"),
  /** Các đáp án được chấp nhận */
  answers: z.array(z.string()).min(1),
  vi: z.string(),
  hint: z.string().optional(),
  explain: z.string().optional(),
});

export const DictationExerciseSchema = z.object({
  type: z.literal("dictation"),
  fr: z.string(),
  vi: z.string(),
});

export const ReorderExerciseSchema = z.object({
  type: z.literal("reorder"),
  /** Câu đúng; các từ cách nhau bởi dấu cách sẽ được xáo trộn */
  fr: z.string(),
  vi: z.string(),
});

export const MatchExerciseSchema = z.object({
  type: z.literal("match"),
  pairs: z.array(PhraseSchema).min(3).max(6),
});

export const SpeakExerciseSchema = z.object({
  type: z.literal("speak"),
  fr: z.string(),
  vi: z.string(),
});

export const ExerciseSchema = z.discriminatedUnion("type", [
  McqExerciseSchema,
  FillExerciseSchema,
  DictationExerciseSchema,
  ReorderExerciseSchema,
  MatchExerciseSchema,
  SpeakExerciseSchema,
]);
export type Exercise = z.infer<typeof ExerciseSchema>;
export type ExerciseOf<T extends Exercise["type"]> = Extract<Exercise, { type: T }>;

export const LessonSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    level: LevelSchema,
    unit: z.string(),
    title: z.string(),
    titleFr: z.string(),
    summary: z.string(),
    minutes: z.number().int().positive(),
    objectives: z.array(z.string()).min(1),
    vocab: z.array(VocabSchema).min(1),
    sections: z.array(SectionSchema),
    exercises: z.array(ExerciseSchema).min(4),
  })
  .superRefine((lesson, ctx) => {
    lesson.exercises.forEach((ex, i) => {
      if (ex.type === "mcq" && ex.answer >= ex.options.length) {
        ctx.addIssue({ code: "custom", path: ["exercises", i, "answer"], message: "answer vượt quá số lựa chọn" });
      }
      if (ex.type === "fill" && ex.sentence.split("___").length !== 2) {
        ctx.addIssue({ code: "custom", path: ["exercises", i, "sentence"], message: "cần đúng một chỗ trống ___" });
      }
    });
  });
export type Lesson = z.infer<typeof LessonSchema>;

export const SyllabusSchema = z.object({
  level: LevelSchema,
  title: z.string(),
  subtitle: z.string(),
  description: z.string(),
  /** Mục tiêu "làm được gì" khi xong cấp độ */
  canDo: z.array(z.string()),
  units: z
    .array(
      z.object({
        slug: z.string(),
        title: z.string(),
        titleFr: z.string(),
        lessons: z.array(
          z.object({
            slug: z.string().regex(/^[a-z0-9-]+$/),
            title: z.string(),
          }),
        ),
      }),
    )
    .min(1),
});
export type Syllabus = z.infer<typeof SyllabusSchema>;

/* ===== Kiểm tra đầu vào ===== */
export const PlacementSchema = z.object({
  questions: z
    .array(
      z.object({
        level: LevelSchema,
        prompt: z.string(),
        audio: z.string().optional(),
        options: z.array(z.string()).min(2),
        answer: z.number().int().nonnegative(),
      }).refine((q) => q.answer < q.options.length, { message: "answer vượt quá số lựa chọn" }),
    )
    .min(8),
});
export type Placement = z.infer<typeof PlacementSchema>;

/* ===== Đề luyện thi ===== */
export const ExamQuestionSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()).min(2).max(4),
  answer: z.number().int().nonnegative(),
  explain: z.string().optional(),
});

export const ExamPartSchema = z.object({
  title: z.string(),
  kind: z.enum(["listening", "reading"]),
  instructions: z.string(),
  items: z
    .array(
      z.object({
        /** Đoạn nghe (sẽ phát audio) hoặc đoạn đọc */
        stimulus: z.string(),
        /** Với bài nghe: có hiện transcript sau khi nộp bài */
        questions: z.array(ExamQuestionSchema).min(1),
      }),
    )
    .min(1),
});

export const ExamSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  exam: z.enum(["tcf", "delf"]),
  title: z.string(),
  level: z.string(),
  description: z.string(),
  minutes: z.number().int().positive(),
  parts: z.array(ExamPartSchema).min(1),
  /** Đề bài viết/nói tham khảo (không tự chấm) */
  productionPrompts: z.array(z.object({ kind: z.enum(["writing", "speaking"]), prompt: z.string(), tips: z.array(z.string()).optional() })).optional(),
});
export type Exam = z.infer<typeof ExamSchema>;

/* ===== Luyện phát âm ===== */
export const PronunciationSchema = z.object({
  topics: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]+$/),
        title: z.string(),
        sound: z.string(),
        explain: z.array(z.string()).min(1),
        tip: z.string(),
        pairs: z.array(z.object({ a: PhraseSchema, b: PhraseSchema })).optional(),
        practice: z.array(PhraseSchema).min(3),
      }),
    )
    .min(1),
});
export type Pronunciation = z.infer<typeof PronunciationSchema>;
