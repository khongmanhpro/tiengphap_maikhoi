import type { Metadata } from "next";
import { getVerbs } from "@/lib/content";
import { VerbFinder } from "@/components/reference/VerbFinder";
import { verbSlug } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Chia động từ tiếng Pháp — bảng chia 6 thì có phát âm",
  description:
    "Tra cách chia các động từ tiếng Pháp thông dụng (être, avoir, aller, faire…) ở présent, passé composé, imparfait, futur, conditionnel, subjonctif — có loa và giải thích tiếng Việt.",
  alternates: { canonical: "/chia-dong-tu" },
};

export default function ConjugationIndexPage() {
  const verbs = getVerbs().map((v) => ({ inf: v.inf, vi: v.vi, slug: verbSlug(v.inf), level: v.level, group: v.group }));
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Chia động từ</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft">
        {verbs.length} động từ thông dụng nhất, đủ 6 thì từ A1 đến B1, có loa cho từng dạng chia. Gõ tiếng Pháp hoặc tiếng Việt, không cần dấu.
      </p>
      <div className="mt-8">
        <VerbFinder verbs={verbs} />
      </div>
    </div>
  );
}
