import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GenderDrill } from "@/components/vocab/GenderDrill";

export const metadata: Metadata = {
  title: "Luyện giống danh từ tiếng Pháp: le ou la ?",
  description:
    "Luyện nhanh giống đực / giống cái của danh từ tiếng Pháp (le hay la) với mẹo đoán giống theo đuôi từ và danh sách ngoại lệ — cho người Việt học A1 → B2.",
  alternates: { canonical: "/tu-vung/giong-tu" },
};

const RULES: [string, string, string][] = [
  ["-tion, -sion", "la nation, la télévision", "f"],
  ["-té", "la liberté, la santé", "f"],
  ["-ure", "la culture, la voiture", "f"],
  ["-ance, -ence", "la chance, la différence", "f"],
  ["-ette, -elle, -esse", "la baguette, la jeunesse", "f"],
  ["-ie, -ade, -ise", "la boulangerie, la salade, la valise", "f"],
  ["-ment", "le moment, le logement", "m"],
  ["-age", "le fromage, le voyage", "m"],
  ["-isme", "le tourisme", "m"],
  ["-eau", "le bureau, le gâteau", "m"],
  ["-ier, -er, -et, -oir", "le cahier, le dîner, le billet, le miroir", "m"],
];

export default function GenderPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/tu-vung" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft size={16} /> Từ vựng
      </Link>
      <h1 className="font-display mt-3 text-4xl font-extrabold">
        <span className="text-bleu">le</span> ou <span className="text-rouge">la</span> ?
      </h1>
      <p className="mt-2 text-lg text-ink-soft">
        Tiếng Việt không có giống nên đây là lỗi người Việt hay mắc nhất. Tin tốt: phần lớn danh từ đoán được giống nhờ <strong>đuôi từ</strong>. Luyện vài phút mỗi ngày để phản xạ thành tự nhiên.
      </p>
      <div className="mt-6">
        <GenderDrill />
      </div>
      <section className="mt-12">
        <h2 className="font-display text-2xl font-extrabold">Mẹo đoán giống theo đuôi từ</h2>
        <p className="mt-2 text-ink-soft">
          Đúng với phần lớn danh từ, nhưng có ngoại lệ (vd. <em>le musée</em>, <em>la plage</em>, <em>l&apos;eau</em> giống cái) — gặp ngoại lệ thì học riêng.
        </p>
        <div className="mt-4 overflow-hidden rounded-2xl border-2 border-ink">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper-2">
              <tr>
                <th className="px-3 py-2">Đuôi</th>
                <th className="px-3 py-2">Ví dụ</th>
                <th className="px-3 py-2">Giống</th>
              </tr>
            </thead>
            <tbody>
              {RULES.map(([end, ex, g]) => (
                <tr key={end} className="border-t-2 border-ink/10">
                  <td className="px-3 py-2 font-semibold">{end}</td>
                  <td className="px-3 py-2 italic">{ex}</td>
                  <td className={`px-3 py-2 font-bold ${g === "m" ? "text-bleu" : "text-rouge"}`}>{g === "m" ? "đực (le)" : "cái (la)"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          Cơ sở: Tucker, Lambert &amp; Rigault (1977) cho thấy người Pháp đoán giống của từ lạ chủ yếu dựa vào âm cuối của từ.
        </p>
      </section>
    </div>
  );
}
