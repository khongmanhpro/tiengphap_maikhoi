import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LEVELS, LevelSchema } from "@/lib/content/schema";
import { getLevelTest } from "@/lib/content";
import { LevelTestRunner } from "@/components/level-test/LevelTestRunner";
import { LEVEL_LABEL } from "@/lib/utils";

type Params = { level: string };

export function generateStaticParams() {
  return LEVELS.filter((lv) => getLevelTest(lv)).map((level) => ({ level }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const lv = LevelSchema.safeParse((await params).level);
  const t = lv.success ? getLevelTest(lv.data) : undefined;
  if (!lv.success || !t) return {};
  return {
    title: `${t.title} — tiếng Pháp ${LEVEL_LABEL[lv.data]}`,
    description: t.description,
    alternates: { canonical: `/kiem-tra/${lv.data}` },
  };
}

export default async function LevelTestPage({ params }: { params: Promise<Params> }) {
  const lv = LevelSchema.safeParse((await params).level);
  const test = lv.success ? getLevelTest(lv.data) : undefined;
  if (!lv.success || !test) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/lo-trinh#${lv.data}`} className="text-sm font-semibold text-ink-soft hover:text-ink">
        ← Lộ trình {LEVEL_LABEL[lv.data]}
      </Link>
      <div className="mt-3">
        <LevelTestRunner test={test} />
      </div>
    </div>
  );
}
