import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getExam, getExams, getRubrics } from "@/lib/content";
import { ExamRunner } from "@/components/exam/ExamRunner";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE } from "@/lib/site";
import { isQuestionPart } from "@/lib/content/schema";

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
  const questions = exam.parts.filter(isQuestionPart).reduce((n, p) => n + p.items.reduce((m, it) => m + it.questions.length, 0), 0);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: exam.title,
    description: exam.description,
    url: `${SITE.url}/luyen-thi/${exam.slug}`,
    inLanguage: "vi",
    educationalLevel: `CEFR ${exam.level}`,
    learningResourceType: "Practice exam",
    timeRequired: `PT${exam.minutes}M`,
    numberOfQuestions: questions,
    about: { "@type": "Thing", name: exam.exam === "tcf" ? "TCF — Test de connaissance du français" : "DELF — Diplôme d'études en langue française" },
    isAccessibleForFree: true,
    provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <JsonLd data={jsonLd} />
      <Link href="/luyen-thi" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} /> Luyện thi
      </Link>
      <div className="mt-4">
        <ExamRunner exam={exam} rubrics={Object.fromEntries(getRubrics().map((r) => [r.id, r]))} />
      </div>
    </div>
  );
}
