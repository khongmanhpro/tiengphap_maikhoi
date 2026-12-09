import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, MessagesSquare, Target } from "lucide-react";
import { LEVELS, LevelSchema, type Level } from "@/lib/content/schema";
import { getLesson, getLessons, getLevelOutline, getNextLesson, getRubric } from "@/lib/content";
import { WritingTask } from "@/components/production/WritingTask";
import { Comprehension } from "@/components/lesson/Comprehension";
import { SpeakingTask } from "@/components/production/SpeakingTask";
import { AudioButton } from "@/components/ui/AudioButton";
import { GrammarSection, VocabCard } from "@/components/lesson/GrammarSection";
import { LessonPractice } from "@/components/lesson/LessonPractice";
import { voiceMap } from "@/lib/audio/voices";
import { LEVEL_LABEL } from "@/lib/utils";
import { SITE } from "@/lib/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { AddPhrase } from "@/components/reference/AddPhrase";

type Params = { level: string; slug: string };

export function generateStaticParams() {
  return LEVELS.flatMap((level) => getLessons(level).map((l) => ({ level, slug: l.slug })));
}

function load(params: Params) {
  const lv = LevelSchema.safeParse(params.level);
  if (!lv.success) return null;
  const lesson = getLesson(lv.data, params.slug);
  return lesson ? { level: lv.data as Level, lesson } : null;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = load(await params);
  if (!r) return {};
  const { lesson } = r;
  return {
    title: `${lesson.title} — Tiếng Pháp ${LEVEL_LABEL[lesson.level]}`,
    description: `${lesson.summary} Bài học tiếng Pháp ${LEVEL_LABEL[lesson.level]} có audio, giải thích tiếng Việt và bài tập.`,
    alternates: { canonical: `/bai-hoc/${lesson.level}/${lesson.slug}` },
  };
}

function rubricFor(id: string) {
  const r = getRubric(id);
  if (!r) throw new Error(`Thiếu barème "${id}" trong content/rubrics.json`);
  return r;
}

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const r = load(await params);
  if (!r) notFound();
  const { level, lesson } = r;
  const outline = getLevelOutline(level);
  const flat = outline.units.flatMap((u) => u.lessons);
  const order = flat.find((l) => l.slug === lesson.slug)?.order;
  const unit = outline.units.find((u) => u.slug === lesson.unit);
  const next = getNextLesson(level, lesson.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lesson.title,
    alternateName: lesson.titleFr,
    description: lesson.summary,
    inLanguage: "vi",
    educationalLevel: `CEFR ${LEVEL_LABEL[level]}`,
    learningResourceType: "Lesson",
    timeRequired: `PT${lesson.minutes}M`,
    teaches: lesson.objectives,
    isAccessibleForFree: true,
    url: `${SITE.url}/bai-hoc/${level}/${lesson.slug}`,
    provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd data={jsonLd} />
      <Link href={`/lo-trinh#${level}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} /> Lộ trình {LEVEL_LABEL[level]}
        {unit && <span className="text-ink-soft/70"> · {unit.title}</span>}
      </Link>

      {/* Tiêu đề */}
      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-ink text-paper">{LEVEL_LABEL[level]} · Bài {order}</span>
          <span className="chip">
            <Clock size={13} /> {lesson.minutes} phút
          </span>
        </div>
        <h1 className="font-display mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">{lesson.title}</h1>
        <p className="font-hand mt-1 text-2xl text-bleu">{lesson.titleFr}</p>
        <p className="mt-3 text-lg text-ink-soft">{lesson.summary}</p>
      </header>

      {/* Mục tiêu */}
      <section className="sticker-sm mt-6 bg-beurre-soft p-5">
        <h2 className="font-display flex items-center gap-2 text-lg font-extrabold">
          <Target size={20} /> Sau bài này, bạn sẽ
        </h2>
        <ul className="mt-2 space-y-1.5">
          {lesson.objectives.map((o) => (
            <li key={o} className="flex gap-2">
              <span className="text-menthe">✓</span> {o}
            </li>
          ))}
        </ul>
      </section>

      {/* Từ vựng */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
          📖 Từ vựng <span className="text-base font-semibold text-ink-soft">({lesson.vocab.length} từ)</span>
        </h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {lesson.vocab.map((v) => (
            <VocabCard key={v.fr} v={v} />
          ))}
        </ul>
      </section>

      {/* Ngữ pháp & hội thoại */}
      {lesson.sections.map((s, i) =>
        s.type === "grammar" ? (
          <GrammarSection key={i} s={s} />
        ) : s.type === "dialogue" ? (
          <section key={i} className="mt-12">
            <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
              <MessagesSquare /> {s.title}
            </h2>
            {s.context && <p className="mt-2 text-ink-soft">{s.context}</p>}
            <Dialogue lines={s.lines} source={`${level}/${lesson.slug}`} />
          </section>
        ) : s.type === "reading" || s.type === "listening" ? (
          <section key={i} className="mt-12">
            <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
              {s.type === "listening" ? "🎧" : "📖"} {s.title}
            </h2>
            <Comprehension section={s} />
          </section>
        ) : (
          <section key={i} className="mt-12">
            <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
              {s.type === "writing" ? "✍️ Luyện viết" : "🎙️ Luyện nói"}
            </h2>
            <div className="mt-4">
              {s.type === "writing" ? <WritingTask task={s.task} rubric={rubricFor(s.task.rubric)} /> : <SpeakingTask task={s.task} rubric={rubricFor(s.task.rubric)} />}
            </div>
          </section>
        ),
      )}

      {/* Luyện tập */}
      <section id="luyen-tap" className="mt-14 scroll-mt-24">
        <LessonPractice
          lessonKey={`${level}/${lesson.slug}`}
          title={lesson.title}
          exercises={lesson.exercises}
          vocab={lesson.vocab.map((v) => ({ fr: v.fr, vi: v.vi, ipa: v.ipa }))}
          nextHref={next ? `/bai-hoc/${next.level}/${next.slug}` : null}
          nextLabel={next?.newLevel ? `Sang ${LEVEL_LABEL[next.level]}` : undefined}
        />
      </section>

      {next && (
        <Link href={`/bai-hoc/${next.level}/${next.slug}`} className="sticker-sm mt-10 flex items-center justify-between gap-4 bg-card p-4 hover:bg-bleu-soft">
          <span>
            <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">
              {next.newLevel ? `🎓 Hoàn thành ${LEVEL_LABEL[level]} · bắt đầu ${LEVEL_LABEL[next.level]}` : "Bài tiếp theo"}
            </span>
            <span className="font-display text-lg font-extrabold">{next.title}</span>
          </span>
          <ArrowRight />
        </Link>
      )}
    </article>
  );
}

function Dialogue({ lines, source }: { lines: { speaker: string; fr: string; vi: string }[]; source: string }) {
  const voices = voiceMap(lines.map((l) => l.speaker));
  const speakers = [...new Set(lines.map((l) => l.speaker))];
  return (
    <ol className="mt-5 space-y-3">
      {lines.map((l, i) => {
        const right = speakers.indexOf(l.speaker) % 2 === 1;
        return (
          <li key={i} className={`flex items-end gap-2 ${right ? "flex-row-reverse" : ""}`}>
            <span
              className={`font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink text-sm font-extrabold ${right ? "bg-beurre" : "bg-bleu text-white"}`}
              title={l.speaker}
            >
              {l.speaker.replace(/^(Mme|M\.)\s*/, "").slice(0, 2)}
            </span>
            <div className={`sticker-sm max-w-[82%] p-3 ${right ? "bg-beurre-soft" : "bg-card"}`}>
              <div className="text-xs font-bold text-ink-soft">{l.speaker}</div>
              <div className="flex items-start gap-2">
                <span className="font-semibold">{l.fr}</span>
                <AudioButton text={l.fr} voice={voices[l.speaker]} size="sm" className="-mt-0.5" />
                <AddPhrase fr={l.fr} vi={l.vi} source={source} className="-mt-0.5" />
              </div>
              <div className="text-sm text-ink-soft">{l.vi}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
