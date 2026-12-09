import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getVerbs } from "@/lib/content";
import { VERB_TENSES } from "@/lib/content/schema";
import { AudioButton } from "@/components/ui/AudioButton";
import { AddToReview } from "@/components/reference/AddToReview";
import { TENSE_INFO, verbFormSpeech } from "@/lib/verbs";
import { verbSlug } from "@/lib/utils";

type Params = { verb: string };

function find(slug: string) {
  return getVerbs().find((v) => verbSlug(v.inf) === slug);
}

export function generateStaticParams() {
  return getVerbs().map((v) => ({ verb: verbSlug(v.inf) }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const v = find((await params).verb);
  if (!v) return {};
  return {
    title: `Chia động từ « ${v.inf} » (${v.vi}) — 6 thì có phát âm`,
    description: `Cách chia động từ ${v.inf} ở présent (${v.tenses.present[0]}), passé composé (${v.tenses.passeCompose[0]}), imparfait, futur, conditionnel, subjonctif — giải thích tiếng Việt.`,
    alternates: { canonical: `/chia-dong-tu/${verbSlug(v.inf)}` },
  };
}

const GROUP = { "1": "Nhóm 1 (-er)", "2": "Nhóm 2 (-ir, nous -issons)", "3": "Nhóm 3 (bất quy tắc)" };

export default async function VerbPage({ params }: { params: Promise<Params> }) {
  const v = find((await params).verb);
  if (!v) notFound();
  const all = getVerbs();
  const i = all.indexOf(v);
  const prev = all[i - 1];
  const next = all[i + 1];
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/chia-dong-tu" className="text-sm font-semibold text-ink-soft hover:text-ink">
        ← Chia động từ
      </Link>
      <header className="mt-3 flex flex-wrap items-center gap-4">
        <AudioButton text={v.inf} size="lg" />
        <div>
          <h1 lang="fr" className="font-display text-4xl font-extrabold sm:text-5xl">
            {v.inf}
          </h1>
          <p className="text-lg text-ink-soft">{v.vi}</p>
        </div>
      </header>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <span className="chip">{GROUP[v.group]}</span>
        <span className="chip">Trợ động từ: {v.aux}</span>
        <span className="chip">
          Phân từ quá khứ: <strong className="ml-1">{v.ppart}</strong>
        </span>
        <span className="chip">Gặp từ {v.level.toUpperCase()}</span>
      </div>
      {v.note && <p className="sticker-sm mt-5 bg-beurre-soft p-4">💡 {v.note}</p>}

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {VERB_TENSES.map((t) => (
          <section key={t} className="sticker-sm bg-card p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold">{TENSE_INFO[t].label}</h2>
              <span className="chip px-2 py-0 text-xs">{TENSE_INFO[t].level}</span>
            </div>
            <p className="mt-0.5 text-sm text-ink-soft">{TENSE_INFO[t].vi}</p>
            <ul className="mt-3 space-y-1.5">
              {v.tenses[t].map((f, k) => {
                const say = verbFormSpeech(f);
                return (
                  <li key={k} className="flex items-center gap-2.5">
                    {say ? <AudioButton text={say} size="sm" label={`Nghe: ${f}`} /> : <span className="inline-block w-8" />}
                    <span lang="fr" className={say ? "font-semibold" : "text-ink-soft"}>
                      {f}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <AddToReview items={[{ fr: v.inf, vi: v.vi }]} source="chia-dong-tu" label="Thêm động từ vào ôn tập" />
        <nav className="flex gap-3 text-sm font-semibold">
          {prev && (
            <Link href={`/chia-dong-tu/${verbSlug(prev.inf)}`} className="text-bleu hover:underline">
              ← {prev.inf}
            </Link>
          )}
          {next && (
            <Link href={`/chia-dong-tu/${verbSlug(next.inf)}`} className="text-bleu hover:underline">
              {next.inf} →
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
