import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import {
  LEVELS,
  ExamSchema,
  LessonSchema,
  LevelTestSchema,
  PlacementSchema,
  PronunciationSchema,
  RubricsSchema,
  SyllabusSchema,
  VerbsSchema,
  type Exam,
  type Rubric,
  type SpeakingTask,
  type WritingTask,
  type Lesson,
  type Level,
  type Syllabus,
} from "./schema";

const CONTENT = path.join(process.cwd(), "content");

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function parseOrThrow<T>(schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false; error: { issues: unknown[] } } }, value: unknown, file: string): T {
  const r = schema.safeParse(value);
  if (!r.success) {
    throw new Error(`Nội dung không hợp lệ: ${path.relative(process.cwd(), file)}\n${JSON.stringify(r.error.issues, null, 2)}`);
  }
  return r.data;
}

const cache = new Map<string, unknown>();
function memo<T>(key: string, fn: () => T): T {
  if (process.env.NODE_ENV === "production" && cache.has(key)) return cache.get(key) as T;
  const v = fn();
  cache.set(key, v);
  return v;
}

export function getSyllabus(level: Level): Syllabus {
  return memo(`syllabus:${level}`, () => {
    const file = path.join(CONTENT, "levels", level, "syllabus.json");
    return parseOrThrow(SyllabusSchema, readJson(file), file);
  });
}

export function getAllSyllabi(): Syllabus[] {
  return LEVELS.map(getSyllabus);
}

export function getLessons(level: Level): Lesson[] {
  return memo(`lessons:${level}`, () => {
    const dir = path.join(CONTENT, "levels", level, "lessons");
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => {
        const file = path.join(dir, f);
        const lesson = parseOrThrow(LessonSchema, readJson(file), file);
        if (lesson.level !== level) throw new Error(`${file}: level "${lesson.level}" khác thư mục "${level}"`);
        if (`${lesson.slug}.json` !== f) throw new Error(`${file}: slug "${lesson.slug}" phải trùng tên file`);
        return lesson;
      });
  });
}

export function getLesson(level: Level, slug: string): Lesson | undefined {
  return getLessons(level).find((l) => l.slug === slug);
}

export function getAllLessons(): Lesson[] {
  return LEVELS.flatMap(getLessons);
}

/** Thứ tự bài trong syllabus, kèm cờ đã soạn hay chưa */
export function getLevelOutline(level: Level) {
  const syllabus = getSyllabus(level);
  const available = new Set(getLessons(level).map((l) => l.slug));
  let order = 0;
  return {
    ...syllabus,
    units: syllabus.units.map((u) => ({
      ...u,
      lessons: u.lessons.map((l) => ({ ...l, order: ++order, available: available.has(l.slug) })),
    })),
  };
}

export type CourseLesson = { key: string; level: Level; title: string };

/** Mọi bài đã soạn theo đúng thứ tự lộ trình A1 → B2 */
export function getCourseOrder(): CourseLesson[] {
  return LEVELS.flatMap((level) =>
    getLevelOutline(level)
      .units.flatMap((u) => u.lessons)
      .filter((l) => l.available)
      .map((l) => ({ key: `${level}/${l.slug}`, level, title: l.title })),
  );
}

/** Bài kế tiếp đã soạn: trong cùng cấp độ, hết cấp thì sang bài đầu tiên của cấp sau */
export function getNextLesson(level: Level, slug: string): { level: Level; slug: string; title: string; newLevel: boolean } | undefined {
  const flat = getLevelOutline(level).units.flatMap((u) => u.lessons);
  const idx = flat.findIndex((l) => l.slug === slug);
  if (idx >= 0) {
    const same = flat.slice(idx + 1).find((l) => l.available);
    if (same) return { level, slug: same.slug, title: same.title, newLevel: false };
  }
  for (const lv of LEVELS.slice(LEVELS.indexOf(level) + 1)) {
    const first = getLevelOutline(lv).units.flatMap((u) => u.lessons).find((l) => l.available);
    if (first) return { level: lv, slug: first.slug, title: first.title, newLevel: true };
  }
  return undefined;
}

export function getPlacement() {
  const file = path.join(CONTENT, "placement.json");
  return memo("placement", () => parseOrThrow(PlacementSchema, readJson(file), file));
}

export function getPronunciation() {
  const file = path.join(CONTENT, "pronunciation.json");
  return memo("pronunciation", () => parseOrThrow(PronunciationSchema, readJson(file), file));
}

export function getExams(): Exam[] {
  return memo("exams", () => {
    const dir = path.join(CONTENT, "exams");
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => {
        const file = path.join(dir, f);
        return parseOrThrow(ExamSchema, readJson(file), file);
      });
  });
}

export function getExam(slug: string) {
  return getExams().find((e) => e.slug === slug);
}

export function getRubrics(): Rubric[] {
  const file = path.join(CONTENT, "rubrics.json");
  return memo("rubrics", () => parseOrThrow(RubricsSchema, readJson(file), file).rubrics);
}

export function getRubric(id: string): Rubric | undefined {
  return getRubrics().find((r) => r.id === id);
}

export type ProductionTaskRef =
  | { kind: "writing"; task: WritingTask; source: string }
  | { kind: "speaking"; task: SpeakingTask; source: string };

/** Mọi bài viết / bài nói trên site (trong đề thi và bài học), tra theo id */
export function getProductionTasks(): Map<string, ProductionTaskRef> {
  return memo("production-tasks", () => {
    const map = new Map<string, ProductionTaskRef>();
    const add = (ref: ProductionTaskRef) => {
      if (map.has(ref.task.id)) throw new Error(`Trùng id bài viết/nói "${ref.task.id}" (${ref.source})`);
      map.set(ref.task.id, ref);
    };
    for (const e of getExams())
      for (const p of e.parts) {
        if (p.kind === "writing") p.tasks.forEach((task) => add({ kind: "writing", task, source: `/luyen-thi/${e.slug}` }));
        if (p.kind === "speaking") p.tasks.forEach((task) => add({ kind: "speaking", task, source: `/luyen-thi/${e.slug}` }));
      }
    for (const l of getAllLessons())
      for (const s of l.sections) {
        if (s.type === "writing") add({ kind: "writing", task: s.task, source: `/bai-hoc/${l.level}/${l.slug}` });
        if (s.type === "speaking") add({ kind: "speaking", task: s.task, source: `/bai-hoc/${l.level}/${l.slug}` });
      }
    return map;
  });
}

export function getProductionTask(id: string): ProductionTaskRef | undefined {
  return getProductionTasks().get(id);
}

export type GuideMeta = {
  slug: string;
  title: string;
  description: string;
  emoji: string;
  order: number;
  updated: string;
};

export function getGuides(): (GuideMeta & { body: string })[] {
  return memo("guides", () => {
    const dir = path.join(CONTENT, "guides");
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".mdx") || f.endsWith(".md"))
      .map((f) => {
        const raw = fs.readFileSync(path.join(dir, f), "utf8");
        const { data, content } = matter(raw);
        const slug = f.replace(/\.mdx?$/, "");
        for (const k of ["title", "description"]) {
          if (!data[k]) throw new Error(`content/guides/${f}: thiếu "${k}" trong frontmatter`);
        }
        return {
          slug,
          title: String(data.title),
          description: String(data.description),
          emoji: String(data.emoji ?? "📘"),
          order: Number(data.order ?? 99),
          updated: String(data.updated ?? ""),
          body: content,
        };
      })
      .sort((a, b) => a.order - b.order);
  });
}

export function getGuide(slug: string) {
  return getGuides().find((g) => g.slug === slug);
}

export function getVerbs() {
  const file = path.join(CONTENT, "verbs.json");
  return memo("verbs", () => (fs.existsSync(file) ? parseOrThrow(VerbsSchema, readJson(file), file).verbs : []));
}

/** Bài kiểm tra cuối cấp (nếu đã soạn) */
export function getLevelTest(level: Level) {
  const file = path.join(CONTENT, "levels", level, "test.json");
  return memo(`test:${level}`, () => (fs.existsSync(file) ? parseOrThrow(LevelTestSchema, readJson(file), file) : undefined));
}

/** Mọi mục ngữ pháp theo cấp, theo thứ tự lộ trình, kèm bài học chứa nó */
export function getGrammarIndex(level: Level) {
  const lessons = new Map(getLessons(level).map((l) => [l.slug, l]));
  return getLevelOutline(level)
    .units.flatMap((u) => u.lessons)
    .flatMap((o) => {
      const l = lessons.get(o.slug);
      if (!l) return [];
      return l.sections.flatMap((s, i) => (s.type === "grammar" ? [{ lesson: l, section: s, anchor: `${l.slug}-${i}` }] : []));
    });
}
