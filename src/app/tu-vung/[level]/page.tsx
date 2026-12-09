import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LEVELS, LevelSchema } from "@/lib/content/schema";
import { getLessons, getLevelOutline } from "@/lib/content";
import { VocabCard } from "@/components/lesson/GrammarSection";
import { AddToReview } from "@/components/reference/AddToReview";
import { LEVEL_LABEL } from "@/lib/utils";

type Params = { level: string };

export function generateStaticParams() {
  return LEVELS.map((level) => ({ level }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const lv = LevelSchema.safeParse((await params).level);
  if (!lv.success) return {};
  const L = LEVEL_LABEL[lv.data];
  return {
    title: `Từ vựng tiếng Pháp ${L} theo chủ đề`,
    description: `Từ vựng tiếng Pháp trình độ ${L} theo chủ đề, có phiên âm IPA, nghĩa tiếng Việt, ví dụ và phát âm.`,
    alternates: { canonical: `/tu-vung/${lv.data}` },
  };
}

export default async function VocabLevelPage({ params }: { params: Promise<Params> }) {
  const lv = LevelSchema.safeParse((await params).level);
  if (!lv.success) notFound();
  const bySlug = new Map(getLessons(lv.data).map((l) => [l.slug, l]));
  const lessons = getLevelOutline(lv.data)
    .units.flatMap((u) => u.lessons)
    .flatMap((o) => (bySlug.get(o.slug) ? [bySlug.get(o.slug)!] : []));
  const total = lessons.reduce((n, l) => n + l.vocab.length, 0);
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/tu-vung" className="text-sm font-semibold text-ink-soft hover:text-ink">
        ← Từ vựng
      </Link>
      <h1 className="font-display mt-2 text-4xl font-extrabold sm:text-5xl">Từ vựng {LEVEL_LABEL[lv.data]}</h1>
      <p className="mt-2 text-lg text-ink-soft">
        {total} từ trong {lessons.length} bài.
      </p>
      <nav aria-label="Chủ đề" className="mt-6 flex flex-wrap gap-2">
        {lessons.map((l) => (
          <a key={l.slug} href={`#${l.slug}`} className="chip hover:bg-bleu-soft">
            {l.title}
          </a>
        ))}
      </nav>
      {lessons.map((l) => (
        <section key={l.slug} id={l.slug} className="mt-12 scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-extrabold">
              <Link href={`/bai-hoc/${lv.data}/${l.slug}`} className="hover:underline">
                {l.title}
              </Link>{" "}
              <span className="text-base font-semibold text-ink-soft">({l.vocab.length})</span>
            </h2>
            <AddToReview items={l.vocab} source={`${lv.data}/${l.slug}`} />
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {l.vocab.map((v) => (
              <VocabCard key={v.fr} v={v} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
