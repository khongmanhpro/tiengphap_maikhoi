import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lightbulb } from "lucide-react";
import { getPronunciation } from "@/lib/content";
import { AudioButton } from "@/components/ui/AudioButton";
import { Rich } from "@/components/lesson/Rich";
import { PracticeList } from "@/components/pronunciation/PracticeList";
import { plainText } from "@/lib/audio/hash";

type Params = { slug: string };

export function generateStaticParams() {
  return getPronunciation().topics.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const t = getPronunciation().topics.find((x) => x.slug === slug);
  if (!t) return {};
  return {
    title: `Phát âm ${t.sound} — ${t.title}`,
    description: plainText(t.explain[0]).slice(0, 155),
    alternates: { canonical: `/phat-am/${t.slug}` },
  };
}

export default async function TopicPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const { topics } = getPronunciation();
  const t = topics.find((x) => x.slug === slug);
  if (!t) notFound();
  const idx = topics.indexOf(t);
  const next = topics[idx + 1];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/phat-am" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} /> Luyện phát âm
      </Link>
      <div className="mt-4 flex items-center gap-4">
        <span className="font-display sticker flex h-20 min-w-20 items-center justify-center bg-beurre px-3 text-3xl font-extrabold">{t.sound}</span>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
      </div>

      <div className="mt-6 space-y-3 text-[17px] leading-relaxed">
        {t.explain.map((p, i) => (
          <p key={i}>
            <Rich text={p} />
          </p>
        ))}
      </div>
      <aside className="mt-5 flex gap-3 rounded-2xl border-2 border-ink bg-menthe-soft p-4">
        <Lightbulb className="mt-0.5 shrink-0 text-menthe" />
        <p>
          <strong>Mẹo luyện: </strong>
          <Rich text={t.tip} />
        </p>
      </aside>

      {t.pairs && t.pairs.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-extrabold">👂 Nghe và phân biệt</h2>
          <p className="mt-1 text-ink-soft">Mỗi cặp chỉ khác nhau một âm. Nghe đi nghe lại cho đến khi tai bạn nhận ra sự khác biệt.</p>
          <ul className="mt-4 grid gap-3">
            {t.pairs.map((p, i) => (
              <li key={i} className="sticker-sm grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-card p-3">
                <div className="flex items-center gap-2">
                  <AudioButton text={p.a.fr} size="sm" />
                  <div>
                    <div className="font-bold">{p.a.fr}</div>
                    <div className="text-xs text-ink-soft">{p.a.vi}</div>
                  </div>
                </div>
                <span className="font-hand text-xl text-ink-soft">vs</span>
                <div className="flex items-center justify-end gap-2 text-right">
                  <div>
                    <div className="font-bold">{p.b.fr}</div>
                    <div className="text-xs text-ink-soft">{p.b.vi}</div>
                  </div>
                  <AudioButton text={p.b.fr} size="sm" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-2xl font-extrabold">🎙️ Đọc và chấm điểm</h2>
        <div className="mt-4">
          <PracticeList slug={t.slug} items={t.practice} />
        </div>
      </section>

      {next && (
        <Link href={`/phat-am/${next.slug}`} className="sticker-sm mt-10 flex items-center justify-between bg-card p-4 hover:bg-bleu-soft">
          <span>
            <span className="block text-xs font-bold uppercase text-ink-soft">Chủ đề tiếp theo</span>
            <span className="font-display text-lg font-extrabold">
              {next.sound} · {next.title}
            </span>
          </span>
          →
        </Link>
      )}
    </div>
  );
}
