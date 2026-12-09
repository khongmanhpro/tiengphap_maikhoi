import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Play } from "lucide-react";
import { LEVELS } from "@/lib/content/schema";
import { getLevelOutline, getLevelTest } from "@/lib/content";
import { MetroLine } from "@/components/home/MetroLine";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE } from "@/lib/site";
import { LessonStatus, LevelProgress, LevelTestCard } from "@/components/lesson/LessonStatus";

export const metadata: Metadata = {
  title: "Lộ trình học tiếng Pháp A1 → B2",
  description: "Lộ trình học tiếng Pháp từ con số 0 đến B2 cho người Việt muốn du học Pháp, chia theo cấp độ CEFR và chủ đề.",
  alternates: { canonical: "/lo-trinh" },
};

const ACCENT: Record<string, string> = { a1: "bg-menthe", a2: "bg-bleu", b1: "bg-beurre", b2: "bg-rouge" };
const TEXT_ON: Record<string, string> = { a1: "text-white", a2: "text-white", b1: "text-ink", b2: "text-white" };

export default function RoadmapPage() {
  const levels = LEVELS.map(getLevelOutline);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Lộ trình học tiếng Pháp A1 → B2",
    itemListElement: levels.map((lv, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Course",
        name: `Tiếng Pháp ${lv.level.toUpperCase()} — ${lv.title}`,
        description: lv.description,
        url: `${SITE.url}/lo-trinh#${lv.level}`,
        inLanguage: "vi",
        educationalLevel: `CEFR ${lv.level.toUpperCase()}`,
        teaches: lv.canDo,
        isAccessibleForFree: true,
        provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
        offers: { "@type": "Offer", price: 0, priceCurrency: "VND", category: "Free" },
        hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: `PT${Math.max(1, Math.round(lv.units.flatMap((u) => u.lessons).length * 0.25))}H` },
      },
    })),
  };
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <JsonLd data={jsonLd} />
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Lộ trình A1 → B2</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft">
        Đi lần lượt từng ga. Bài có nút ▶ đã sẵn sàng; bài có ổ khoá đang được biên soạn.
      </p>
      <div className="mt-10">
        <MetroLine compact />
      </div>

      <div className="mt-14 space-y-16">
        {levels.map((lv) => {
          const keys = lv.units.flatMap((u) => u.lessons.filter((l) => l.available).map((l) => `${lv.level}/${l.slug}`));
          return (
            <section key={lv.level} id={lv.level} className="scroll-mt-24">
              <div className={`sticker ${ACCENT[lv.level]} ${TEXT_ON[lv.level]} p-6 sm:p-8`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-3xl font-extrabold sm:text-4xl">{lv.title}</h2>
                    <p className="font-hand text-xl opacity-90">{lv.subtitle}</p>
                  </div>
                  <div className="rounded-full bg-card px-3 py-1.5 text-ink">
                    <LevelProgress level={lv.level} keys={keys} />
                  </div>
                </div>
                <p className="mt-3 max-w-2xl opacity-90">{lv.description}</p>
                <ul className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
                  {lv.canDo.map((c) => (
                    <li key={c} className="flex gap-2">
                      <span>✓</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-5 border-l-[3px] border-dashed border-ink/30 pl-5 sm:ml-6 sm:pl-8">
                {lv.units.map((u) => (
                  <div key={u.slug}>
                    <h3 className="font-display text-xl font-extrabold">
                      {u.title} <span className="font-hand text-lg font-normal text-ink-soft">· {u.titleFr}</span>
                    </h3>
                    <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                      {u.lessons.map((l) =>
                        l.available ? (
                          <li key={l.slug}>
                            <Link
                              href={`/bai-hoc/${lv.level}/${l.slug}`}
                              className="sticker-sm group flex items-center gap-3 bg-card p-3.5 transition hover:-translate-y-0.5 hover:bg-bleu-soft"
                            >
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-bleu text-white group-hover:scale-110">
                                <Play size={16} fill="currentColor" />
                              </span>
                              <span className="flex-1">
                                <span className="block text-xs font-bold text-ink-soft">Bài {l.order}</span>
                                <span className="font-semibold">{l.title}</span>
                              </span>
                              <LessonStatus lessonKey={`${lv.level}/${l.slug}`} />
                            </Link>
                          </li>
                        ) : (
                          <li key={l.slug} className="flex items-center gap-3 rounded-[0.9rem] border-2 border-dashed border-ink/35 p-3.5 text-ink-soft">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-ink/35">
                              <Lock size={15} />
                            </span>
                            <span className="flex-1">
                              <span className="block text-xs font-bold">Bài {l.order} · Sắp ra mắt</span>
                              <span className="font-semibold">{l.title}</span>
                            </span>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                ))}
              </div>
              {getLevelTest(lv.level) && <LevelTestCard level={lv.level} keys={keys} />}
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold sm:ml-6">
                <Link href={`/ngu-phap/${lv.level}`} className="text-bleu hover:underline">
                  Tra ngữ pháp {lv.level.toUpperCase()} →
                </Link>
                <Link href={`/tu-vung/${lv.level}`} className="text-bleu hover:underline">
                  Từ vựng {lv.level.toUpperCase()} →
                </Link>
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
