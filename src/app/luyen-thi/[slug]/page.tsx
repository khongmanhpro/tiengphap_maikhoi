import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getExam, getExams, getRubrics } from "@/lib/content";
import { ExamRunner } from "@/components/exam/ExamRunner";

type Params = { slug: string };

export function generateStaticParams() {
  return getExams().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const e = getExam((await params).slug);
  if (!e) return {};
  return { title: e.title, description: e.description, alternates: { canonical: `/luyen-thi/${e.slug}` } };
}

export default async function ExamPage({ params }: { params: Promise<Params> }) {
  const exam = getExam((await params).slug);
  if (!exam) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/luyen-thi" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} /> Luyện thi
      </Link>
      <div className="mt-4">
        <ExamRunner exam={exam} rubrics={Object.fromEntries(getRubrics().map((r) => [r.id, r]))} />
      </div>
    </div>
  );
}
