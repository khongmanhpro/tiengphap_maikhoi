import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { ArrowLeft } from "lucide-react";
import { getGuide, getGuides } from "@/lib/content";
import { SITE } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams() {
  return getGuides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return { title: g.title, description: g.description, alternates: { canonical: `/cam-nang/${g.slug}` }, openGraph: { type: "article", title: g.title, description: g.description } };
}

export default async function GuidePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  const all = getGuides();
  const idx = all.findIndex((x) => x.slug === slug);
  const next = all[idx + 1];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: g.title,
    description: g.description,
    inLanguage: "vi",
    dateModified: g.updated || undefined,
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
    mainEntityOfPage: `${SITE.url}/cam-nang/${g.slug}`,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/cam-nang" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} /> Cẩm nang du học
      </Link>
      <header className="mt-4">
        <span className="text-5xl">{g.emoji}</span>
        <h1 className="font-display mt-2 text-4xl font-extrabold leading-tight">{g.title}</h1>
        <p className="mt-2 text-lg text-ink-soft">{g.description}</p>
        {g.updated && <p className="mt-2 text-sm text-ink-soft">Cập nhật: {g.updated}</p>}
      </header>
      <div className="prose-guide sticker mt-8 overflow-x-auto bg-card p-6 sm:p-8">
        <MDXRemote source={g.body} options={{ mdxOptions: { format: "md", remarkPlugins: [remarkGfm] } }} />
      </div>
      {next && (
        <Link href={`/cam-nang/${next.slug}`} className="sticker-sm mt-8 flex items-center justify-between bg-card p-4 hover:bg-bleu-soft">
          <span>
            <span className="block text-xs font-bold uppercase text-ink-soft">Bài tiếp theo</span>
            <span className="font-display text-lg font-extrabold">
              {next.emoji} {next.title}
            </span>
          </span>
          →
        </Link>
      )}
    </article>
  );
}
