import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LEVELS, LevelSchema } from "@/lib/content/schema";
import { getLevelTest, getSyllabus } from "@/lib/content";
import { Certificate } from "@/components/level-test/Certificate";
import { LEVEL_LABEL } from "@/lib/utils";

type Params = { level: string };

export function generateStaticParams() {
  return LEVELS.filter((lv) => getLevelTest(lv)).map((level) => ({ level }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const lv = LevelSchema.safeParse((await params).level);
  if (!lv.success) return {};
  return { title: `Chứng nhận hoàn thành ${LEVEL_LABEL[lv.data]}`, robots: { index: false } };
}

export default async function CertificatePage({ params }: { params: Promise<Params> }) {
  const lv = LevelSchema.safeParse((await params).level);
  if (!lv.success || !getLevelTest(lv.data)) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Certificate level={lv.data} canDo={getSyllabus(lv.data).canDo} />
    </div>
  );
}
