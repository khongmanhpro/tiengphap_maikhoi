import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { LEVELS, LevelSchema } from "@/lib/content/schema";
import { getGrammarIndex } from "@/lib/content";
import { GrammarSection } from "@/components/lesson/GrammarSection";
import { LEVEL_LABEL } from "@/lib/utils";

type Params = { level: string };

export function generateStaticParams() {
  return LEVELS.map((level) => ({ level }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { level } = await params;
  const lv = LevelSchema.safeParse(level);
  if (!lv.success) return {};
  const L = LEVEL_LABEL[lv.data];
  return {
    title: `Ngữ pháp tiếng Pháp ${L} — giải thích bằng tiếng Việt`,
    description: `Toàn bộ ngữ pháp tiếng Pháp trình độ ${L}: ${getGrammarIndex(lv.data)
      .slice(0, 6)
      .map((i) => i.section.title)
      .join(", ")}…`,
    alternates: { canonical: `/ngu-phap/${lv.data}` },
  };
}

export default async function GrammarLevelPage({ params }: { params: Promise<Params> }) {
  const lv = LevelSchema.safeParse((await params).level);
  if (!lv.success) notFound();
  const items = getGrammarIndex(lv.data);
  // gom theo bài học, giữ thứ tự lộ trình
  const groups: { lesson: (typeof items)[number]["lesson"]; items: typeof items }[] = [];
  for (const it of items) {
    const g = groups.at(-1);
    if (g && g.lesson.slug === it.lesson.slug) g.items.push(it);
    else groups.push({ lesson: it.lesson, items: [it] });
  }
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/ngu-phap" className="text-sm font-semibold text-ink-soft hover:text-ink">
        ← Ngữ pháp
      </Link>
      <h1 className="font-display mt-2 text-4xl font-extrabold sm:text-5xl">Ngữ pháp {LEVEL_LABEL[lv.data]}</h1>
      <nav aria-label="Mục lục" className="sticker-sm mt-6 bg-beurre-soft p-5">
        <ol className="grid gap-1 text-sm sm:grid-cols-2">
          {items.map((it) => (
            <li key={it.anchor}>
              <a href={`#${it.anchor}`} className="hover:underline">
                {it.section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {groups.map((g) => (
        <div key={g.lesson.slug} className="mt-14">
          <Link
            href={`/bai-hoc/${lv.data}/${g.lesson.slug}`}
            className="group flex items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-bleu-soft px-4 py-3"
          >
            <span>
              <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">Trong bài</span>
              <span className="font-display text-lg font-extrabold">{g.lesson.title}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-bleu">
              Học & luyện tập <ArrowRight size={16} className="transition group-hover:translate-x-1" />
            </span>
          </Link>
          {g.items.map((it) => (
            <GrammarSection key={it.anchor} id={it.anchor} s={it.section} />
          ))}
        </div>
      ))}
    </div>
  );
}
