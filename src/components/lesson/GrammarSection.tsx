import { Lightbulb } from "lucide-react";
import type { GrammarSection as GrammarSectionData, Vocab } from "@/lib/content/schema";
import { AddPhrase } from "@/components/reference/AddPhrase";
import { AudioButton } from "@/components/ui/AudioButton";
import { Rich } from "@/components/lesson/Rich";
import { tableCellSpeech } from "@/lib/audio/hash";

/** Một mục ngữ pháp: giải thích, bảng (có loa), ví dụ, mẹo — dùng trong bài học và trang tra cứu ngữ pháp */
export function GrammarSection({ s, id }: { s: GrammarSectionData; id?: string }) {
  return (
    <section id={id} className="mt-12 scroll-mt-24">
      <h2 className="font-display text-2xl font-extrabold sm:text-3xl">✏️ {s.title}</h2>
      <div className="mt-4 space-y-3 text-[17px] leading-relaxed">
        {s.body.map((p, j) => (
          <p key={j}>
            <Rich text={p} />
          </p>
        ))}
      </div>
      {s.table && (
        <div className="sticker-sm mt-5 overflow-x-auto bg-card">
          <table className="w-full min-w-[480px] text-left text-[15px]">
            <thead className="bg-bleu-soft">
              <tr>
                {s.table.headers.map((h, hi) => (
                  <th key={hi} className="border-b-2 border-ink px-4 py-2.5 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.table.rows.map((row, ri) => (
                <tr key={ri} className="odd:bg-paper/60">
                  {row.map((c, ci) => (
                    <td key={ci} className="border-t border-ink/15 px-4 py-2.5">
                      {s.table?.speak?.includes(ci) && tableCellSpeech(s.table, ri, ci) ? (
                        <span className="flex items-start gap-2.5">
                          <AudioButton
                            text={tableCellSpeech(s.table, ri, ci)}
                            size="sm"
                            label={`Nghe: ${c.replace(/\*\*/g, "")}`}
                          />
                          <span className={c.length <= 40 ? "pt-1 font-semibold" : "pt-1"}>
                            <Rich text={c} />
                          </span>
                        </span>
                      ) : (
                        <Rich text={c} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {s.examples && (
        <ul className="mt-5 space-y-2">
          {s.examples.map((e) => (
            <li key={e.fr} className="flex items-start gap-3 rounded-xl bg-card/70 p-3">
              <AudioButton text={e.fr} size="sm" />
              <div className="flex-1">
                <div className="font-semibold italic">{e.fr}</div>
                <div className="text-sm text-ink-soft">{e.vi}</div>
              </div>
              <AddPhrase fr={e.fr} vi={e.vi} source="cau-mau" />
            </li>
          ))}
        </ul>
      )}
      {s.tip && (
        <aside className="mt-5 flex gap-3 rounded-2xl border-2 border-ink bg-menthe-soft p-4">
          <Lightbulb className="mt-0.5 shrink-0 text-menthe" />
          <p>
            <strong className="font-bold">Mẹo cho người Việt: </strong>
            <Rich text={s.tip} />
          </p>
        </aside>
      )}
    </section>
  );
}

const GENDER = { m: { label: "đực", cls: "bg-bleu-soft text-bleu" }, f: { label: "cái", cls: "bg-rouge-soft text-rouge" } };

/** Thẻ một từ vựng có loa, phiên âm, giống, ví dụ */
export function VocabCard({ v }: { v: Vocab }) {
  return (
    <li className="sticker-sm flex gap-3 bg-card p-4">
      <AudioButton text={v.fr} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-bold">{v.fr}</span>
          {v.ipa && <span className="text-sm text-ink-soft">{v.ipa}</span>}
          {v.gender && <span className={`rounded-full px-1.5 text-[11px] font-bold ${GENDER[v.gender].cls}`}>{GENDER[v.gender].label}</span>}
        </div>
        <div className="text-ink-soft">{v.vi}</div>
        {v.example && (
          <div className="mt-2 border-t-2 border-dashed border-ink/15 pt-2 text-sm">
            <span className="flex items-center gap-1.5 font-semibold italic">
              {v.example.fr} <AudioButton text={v.example.fr} size="sm" className="scale-75" />
            </span>
            <span className="text-ink-soft">{v.example.vi}</span>
          </div>
        )}
      </div>
    </li>
  );
}
