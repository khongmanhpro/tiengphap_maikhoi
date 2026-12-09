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

/* ===== Bài viết / bài nói tự do (dùng chung cho bài học và đề thi) ===== */
const TaskBase = {
  /** Mã duy nhất toàn site — dùng để lưu điểm và để máy chủ tra đề khi AI chấm */
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  /** Đề bài bằng tiếng Pháp (có thể nhiều dòng) */
  prompt: z.string(),
  /** Dịch / giải thích đề bằng tiếng Việt */
  promptVi: z.string().optional(),
  /** Cấp độ mục tiêu, vd. "A2", "B1", "B2" — để AI chấm đúng mức */
  level: z.string(),
  /** Mã barème trong content/rubrics.json */
  rubric: z.string(),
  /** Bài mẫu tham khảo */
  model: z.string(),
  /** Các ý đề bài bắt buộc phải có — người học tự đánh dấu */
  checklist: z.array(z.string()).min(1),
  tips: z.array(z.string()).optional(),
};

export const WritingTaskSchema = z.object({
  ...TaskBase,
  minWords: z.number().int().positive(),
  maxWords: z.number().int().positive().optional(),
  minutes: z.number().int().positive().optional(),
});
export type WritingTask = z.infer<typeof WritingTaskSchema>;

export const SpeakingTaskSchema = z.object({
  ...TaskBase,
  prepSeconds: z.number().int().nonnegative(),
  speakSeconds: z.number().int().positive(),
});
export type SpeakingTask = z.infer<typeof SpeakingTaskSchema>;

export const RubricSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  /** Giải thích ngắn bằng tiếng Việt */
  description: z.string(),
  criteria: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/),
        label: z.string(),
        vi: z.string(),
        max: z.number().positive(),
        /** Tiêu chí AI không chấm được từ văn bản (vd. phát âm) — người học tự chấm */
        selfOnly: z.boolean().optional(),
      }),
    )
    .min(1),
});
export type Rubric = z.infer<typeof RubricSchema>;
export const RubricsSchema = z.object({ rubrics: z.array(RubricSchema).min(1) });

/** Câu hỏi trắc nghiệm đọc / nghe hiểu (dùng chung bài học và đề thi) */
export const ComprehensionQuestionSchema = z
  .object({
    prompt: z.string(),
    options: z.array(z.string()).min(2).max(4),
    answer: z.number().int().nonnegative(),
    explain: z.string().optional(),
  })
  .refine((q) => q.answer < q.options.length, { message: "answer vượt quá số lựa chọn" });

export const ReadingSectionSchema = z.object({
  type: z.literal("reading"),
  title: z.string(),
  /** Giới thiệu ngắn bằng tiếng Việt: đây là loại văn bản gì, đọc để làm gì */
  intro: z.string().optional(),
  /** Văn bản tiếng Pháp (xuống dòng bằng \n) */
  text: z.string(),
  /** Từ khó trong bài */
  glossary: z.array(PhraseSchema).optional(),
  questions: z.array(ComprehensionQuestionSchema).min(2),
});
export type ReadingSection = z.infer<typeof ReadingSectionSchema>;

export const ListeningSectionSchema = z.object({
  type: z.literal("listening"),
  title: z.string(),
  intro: z.string().optional(),
  /** Kịch bản nghe; hội thoại: mỗi lượt một dòng bắt đầu bằng "— " */
  script: z.string(),
  questions: z.array(ComprehensionQuestionSchema).min(2),
});
export type ListeningSection = z.infer<typeof ListeningSectionSchema>;

export const WritingSectionSchema = z.object({ type: z.literal("writing"), task: WritingTaskSchema });
export const SpeakingSectionSchema = z.object({ type: z.literal("speaking"), task: SpeakingTaskSchema });

export const SectionSchema = z.discriminatedUnion("type", [
  GrammarSectionSchema,
  DialogueSectionSchema,
  ReadingSectionSchema,
  ListeningSectionSchema,
  WritingSectionSchema,
  SpeakingSectionSchema,
]);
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
        /** Từ vựng mở rộng theo chủ đề của unit — không bắt buộc học trong bài, hiện ở /tu-vung */
        extraVocab: z.array(VocabSchema).optional(),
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
export const ExamQuestionSchema = z
  .object({
    prompt: z.string(),
    options: z.array(z.string()).min(2).max(4),
    answer: z.number().int().nonnegative(),
    explain: z.string().optional(),
  })
  .refine((q) => q.answer < q.options.length, { message: "answer vượt quá số lựa chọn" });

export const ExamQuestionItemSchema = z.object({
  /** Đoạn nghe (sẽ phát audio) hoặc đoạn đọc. Phần ngữ pháp có thể bỏ trống. */
  stimulus: z.string().optional(),
  questions: z.array(ExamQuestionSchema).min(1),
});

/** Phần trắc nghiệm: nghe, đọc hoặc cấu trúc ngôn ngữ (TCF) */
export const ExamQuestionPartSchema = z.object({
  title: z.string(),
  kind: z.enum(["listening", "reading", "grammar"]),
  instructions: z.string(),
  items: z.array(ExamQuestionItemSchema).min(1),
});
export type ExamQuestionPart = z.infer<typeof ExamQuestionPartSchema>;

export const ExamWritingPartSchema = z.object({
  title: z.string(),
  kind: z.literal("writing"),
  instructions: z.string(),
  tasks: z.array(WritingTaskSchema).min(1),
});

export const ExamSpeakingPartSchema = z.object({
  title: z.string(),
  kind: z.literal("speaking"),
  instructions: z.string(),
  tasks: z.array(SpeakingTaskSchema).min(1),
});

export const ExamPartSchema = z.union([ExamQuestionPartSchema, ExamWritingPartSchema, ExamSpeakingPartSchema]);
export type ExamPart = z.infer<typeof ExamPartSchema>;

export function isQuestionPart(p: ExamPart): p is ExamQuestionPart {
  return p.kind === "listening" || p.kind === "reading" || p.kind === "grammar";
}

export const ExamSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  exam: z.enum(["tcf", "delf"]),
  title: z.string(),
  level: z.string(),
  description: z.string(),
  /** Thời gian cho các phần trắc nghiệm (phần viết/nói có đồng hồ riêng trong từng đề) */
  minutes: z.number().int().positive(),
  parts: z.array(ExamPartSchema).min(1),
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

/* ===== Kiểm tra cuối cấp (content/levels/<lv>/test.json) ===== */
export const LevelTestSchema = z.object({
  level: LevelSchema,
  title: z.string(),
  description: z.string(),
  minutes: z.number().int().positive(),
  /** Phần trăm câu đúng tối thiểu để nhận chứng nhận */
  passPct: z.number().int().min(1).max(100),
  parts: z.array(ExamQuestionPartSchema).min(1),
});
export type LevelTest = z.infer<typeof LevelTestSchema>;

/* ===== Bảng chia động từ (content/verbs.json) ===== */
const Six = z.array(z.string().min(1)).length(6);
export const VERB_TENSES = ["present", "passeCompose", "imparfait", "futur", "conditionnel", "subjonctif"] as const;
export const VerbSchema = z.object({
  /** Động từ nguyên mẫu, vd. "aller", "se lever" */
  inf: z.string(),
  vi: z.string(),
  group: z.enum(["1", "2", "3"]),
  aux: z.enum(["avoir", "être"]),
  ppart: z.string(),
  /** Cấp độ bắt đầu gặp động từ này */
  level: LevelSchema,
  /** Ghi chú ngắn bằng tiếng Việt (bất quy tắc, lưu ý chính tả…) */
  note: z.string().optional(),
  /** Mỗi thì 6 ngôi đầy đủ chủ ngữ: je/j', tu, il/elle/on, nous, vous, ils/elles; subjonctif có "que" */
  tenses: z.object({
    present: Six,
    passeCompose: Six,
    imparfait: Six,
    futur: Six,
    conditionnel: Six,
    subjonctif: Six,
  }),
});
export type Verb = z.infer<typeof VerbSchema>;
export const VerbsSchema = z.object({ verbs: z.array(VerbSchema).min(1) });
