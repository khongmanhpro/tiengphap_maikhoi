/**
 * Kiểm tra toàn bộ nội dung trong content/ theo schema Zod.
 * Chạy: npm run validate
 */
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
} from "../src/lib/content/schema";

const ROOT = path.join(process.cwd(), "content");
let errors = 0;
let count = 0;
/** Mọi bài viết/nói: id → nơi xuất hiện, và barème nó dùng */
const tasks: { id: string; rubric: string; where: string }[] = [];

function check(file: string, schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: unknown[] } } }) {
  count++;
  try {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    const r = schema.safeParse(data);
    if (!r.success) {
      errors++;
      console.error(`✗ ${path.relative(process.cwd(), file)}`);
      console.error(JSON.stringify(r.error?.issues, null, 2));
    }
    return data;
  } catch (e) {
    errors++;
    console.error(`✗ ${path.relative(process.cwd(), file)}: ${(e as Error).message}`);
  }
}

for (const level of LEVELS) {
  const syl = check(path.join(ROOT, "levels", level, "syllabus.json"), SyllabusSchema);
  const planned = new Set<string>(syl?.units?.flatMap((u: { lessons: { slug: string }[] }) => u.lessons.map((l) => l.slug)) ?? []);
  const testFile = path.join(ROOT, "levels", level, "test.json");
  if (fs.existsSync(testFile)) {
    const t = check(testFile, LevelTestSchema);
    if (t && t.level !== level) { errors++; console.error(`✗ ${level}/test.json: level sai`); }
  }
  const dir = path.join(ROOT, "levels", level, "lessons");
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const lesson = check(path.join(dir, f), LessonSchema);
    if (!lesson) continue;
    if (lesson.slug + ".json" !== f) { errors++; console.error(`✗ ${f}: slug khác tên file`); }
    if (lesson.level !== level) { errors++; console.error(`✗ ${f}: level sai`); }
    if (!planned.has(lesson.slug)) { errors++; console.error(`✗ ${f}: slug không có trong syllabus ${level}`); }
    for (const sec of lesson.sections ?? [])
      if (sec.type === "writing" || sec.type === "speaking") tasks.push({ id: sec.task.id, rubric: sec.task.rubric, where: `${level}/${f}` });
  }
}

for (const [file, schema] of [
  ["placement.json", PlacementSchema],
  ["pronunciation.json", PronunciationSchema],
  ...(fs.existsSync(path.join(ROOT, "verbs.json")) ? ([["verbs.json", VerbsSchema]] as const) : []),
] as const) {
  const p = path.join(ROOT, file);
  if (fs.existsSync(p)) check(p, schema);
  else console.warn(`! thiếu content/${file}`);
}

const examDir = path.join(ROOT, "exams");
for (const f of fs.readdirSync(examDir).filter((f) => f.endsWith(".json"))) {
  const exam = check(path.join(examDir, f), ExamSchema);
  if (exam) {
    if (exam.slug + ".json" !== f) { errors++; console.error(`✗ exams/${f}: slug khác tên file`); }
    type Part = { kind: string; items?: { questions: { answer: number; options: string[] }[] }[]; tasks?: { id: string; rubric: string }[] };
    exam.parts?.forEach((p: Part, pi: number) => {
      p.items?.forEach((it, ii) =>
        it.questions.forEach((q, qi) => {
          if (q.answer >= q.options.length) { errors++; console.error(`✗ exams/${f}: parts[${pi}].items[${ii}].questions[${qi}] answer vượt số lựa chọn`); }
        }),
      );
      p.tasks?.forEach((t) => tasks.push({ id: t.id, rubric: t.rubric, where: `exams/${f}` }));
    });
  }
}

const rubrics = check(path.join(ROOT, "rubrics.json"), RubricsSchema);
const rubricIds = new Set<string>((rubrics?.rubrics ?? []).map((r: { id: string }) => r.id));
const seen = new Map<string, string>();
for (const t of tasks) {
  if (seen.has(t.id)) { errors++; console.error(`✗ id bài viết/nói "${t.id}" bị trùng: ${seen.get(t.id)} và ${t.where}`); }
  seen.set(t.id, t.where);
  if (!rubricIds.has(t.rubric)) { errors++; console.error(`✗ ${t.where}: barème "${t.rubric}" (đề ${t.id}) không có trong rubrics.json`); }
}

const guideDir = path.join(ROOT, "guides");
for (const f of fs.readdirSync(guideDir).filter((f) => /\.mdx?$/.test(f))) {
  count++;
  const { data } = matter(fs.readFileSync(path.join(guideDir, f), "utf8"));
  if (!data.title || !data.description) { errors++; console.error(`✗ guides/${f}: thiếu title/description`); }
}

if (errors) {
  console.error(`\n${errors} lỗi trong ${count} file.`);
  process.exit(1);
}
console.log(`✓ ${count} file nội dung hợp lệ.`);
