"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { progress, useProgress } from "@/lib/progress/store";
import type { ProgressState } from "@/lib/progress/types";
import { checkWord, clozeOf, displayFr, genderHint, shortVi, type Deck, type VocabBank, type Word } from "@/lib/vocab/words";
import { playFrench, stopAudio } from "@/lib/audio/player";
import { AudioButton } from "@/components/ui/AudioButton";
import { AccentKeys } from "@/components/exercises/Fill";
import { cn } from "@/lib/utils";
import { GENDER_BG, GENDER_LABEL, WordFace } from "./WordFace";
import { MnemonicBox } from "./MnemonicBox";

/** Mỗi lượt chỉ 6 từ mới: nhóm nhỏ dễ mã hoá hơn (giới hạn trí nhớ làm việc) */
const NEW_PER_SESSION = 6;
/** Đan xen thêm vài từ cũ đến hạn để ôn xen kẽ */
const REVIEW_PER_SESSION = 4;

/** Các bậc gợi nhớ, từ dễ (nhận biết) đến khó (tự viết ra) — Nation 2001: tiếp nhận → sản sinh */
const STEPS = [
  { name: "Nhận biết", note: "Nhìn và nghe từ, chọn nghĩa" },
  { name: "Nghe", note: "Chỉ nghe, nhận ra từ — nối âm thanh với chữ viết" },
  { name: "Ngữ cảnh", note: "Đặt từ vào câu thật" },
  { name: "Tự nhớ lại", note: "Gợi nhớ chủ động: tự viết ra từ trí nhớ (Roediger & Karpicke 2006)" },
] as const;
const LAST = STEPS.length - 1;

type Item = { id: string; step: number; errors: number; isNew: boolean };
type Phase = "intro" | "pretest" | "learn" | "practice" | "done" | "empty";

/** Chọn 3 phương án nhiễu: ưu tiên cùng cấp + cùng từ loại, rồi cùng cấp, rồi cùng từ loại — để không lộ đáp án vì "lạc loài" */
function distractors(bank: VocabBank, w: Word, key: (x: Word) => string) {
  const all = shuffle(Object.values(bank.words).filter((x) => x.id !== w.id));
  const samePos = (x: Word) => (x.pos ?? "") === (w.pos ?? "");
  const tiers = [all.filter((x) => x.level === w.level && samePos(x)), all.filter((x) => x.level === w.level), all.filter(samePos), all];
  const seen = new Set([key(w).toLowerCase()]);
  const out: Word[] = [];
  for (const x of tiers.flat()) {
    const k = key(x).toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
    if (out.length === 3) break;
  }
  return out;
}

function shuffle<T>(a: T[]) {
  return [...a].sort(() => Math.random() - 0.5);
}

/** Đánh giá FSRS từ số lần sai trong phiên */
function gradeFrom(errors: number): 1 | 2 | 3 {
  return errors === 0 ? 3 : errors === 1 ? 2 : 1;
}

/** Chọn từ cho phiên: từ mới của bộ + vài từ đến hạn (ưu tiên cùng bộ, rồi cùng cấp) */
function pickSession(bank: VocabBank, deck: Deck | "tu-kho", p: ProgressState, now = new Date()): Item[] {
  const inSrs = (id: string) => Boolean(p.srs[id]);
  const due = (id: string) => p.srs[id] && new Date(p.srs[id].card.due) <= now;
  if (deck === "tu-kho") {
    return Object.values(p.srs)
      .filter((s) => bank.words[s.id] && s.card.lapses >= 2)
      .sort((a, b) => b.card.lapses - a.card.lapses)
      .slice(0, 8)
      .map((s) => ({ id: s.id, step: 1, errors: 0, isNew: false }));
  }
  const fresh = deck.words.filter((id) => !inSrs(id)).slice(0, NEW_PER_SESSION);
  const sameDeckDue = deck.words.filter(due);
  const levelDue = Object.keys(p.srs).filter((id) => bank.words[id]?.level === deck.level && due(id) && !deck.words.includes(id));
  const reviews = [...sameDeckDue, ...levelDue].slice(0, fresh.length ? REVIEW_PER_SESSION : 10);
  // bộ đã học hết và không có từ đến hạn: ôn lại những từ yếu nhất của bộ
  const weakest = !fresh.length && !reviews.length ? [...deck.words].sort((a, b) => (p.srs[a]?.card.stability ?? 0) - (p.srs[b]?.card.stability ?? 0)).slice(0, 8) : [];
  return [
    ...fresh.map((id) => ({ id, step: 0, errors: 0, isNew: true })),
    ...[...reviews, ...weakest].map((id) => ({ id, step: 2, errors: 0, isNew: false })),
  ];
}

export function SmartSession({ bank, deckId }: { bank: VocabBank; deckId: string }) {
  const p = useProgress();
  const deck = deckId === "tu-kho" ? ("tu-kho" as const) : bank.decks.find((d) => d.id === deckId);
  const [items, setItems] = useState<Item[] | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [cursor, setCursor] = useState(0);
  /** Hàng đợi id theo thứ tự xuất hiện; từ trả lời sai được đưa lại gần hơn */
  const [queue, setQueue] = useState<string[]>([]);
  const [pretest, setPretest] = useState<Record<string, boolean>>({});
  const lastId = useRef<string | null>(null);

  const start = useCallback(() => {
    if (!deck) return;
    const picked = pickSession(bank, deck, progress.get());
    setItems(picked);
    setPretest({});
    setCursor(0);
    lastId.current = null;
    if (!picked.length) return setPhase("empty");
    const newOnes = picked.filter((i) => i.isNew);
    // từ mới: đoán trước rồi học; sau đó luyện đan xen mới + cũ
    setQueue(shuffle(picked.map((i) => i.id)));
    setPhase(newOnes.length ? "pretest" : "practice");
  }, [bank, deck]);

  if (!deck) {
    return (
      <div className="sticker bg-card p-8 text-center">
        <p className="font-semibold">Không tìm thấy bộ từ này.</p>
        <Link href="/tu-vung" className="btn btn-primary mt-4">
          Về trang Từ vựng
        </Link>
      </div>
    );
  }

  const title = deck === "tu-kho" ? "Từ hay quên" : deck.title;
  const newItems = items?.filter((i) => i.isNew) ?? [];

  if (phase === "intro") return <Intro deck={deck} p={p} title={title} onStart={start} />;

  if (phase === "empty")
    return (
      <div className="sticker bg-card p-8 text-center">
        <div className="text-5xl">🎉</div>
        <h2 className="font-display mt-2 text-2xl font-extrabold">Không còn từ nào cần học ở đây</h2>
        <p className="mt-2 text-ink-soft">{deck === "tu-kho" ? "Bạn chưa có từ nào hay quên. Tuyệt!" : "Bộ này đã học xong và chưa có từ đến hạn ôn."}</p>
        <Link href="/tu-vung" className="btn btn-primary mt-5">
          Chọn bộ khác
        </Link>
      </div>
    );

  if (!items) return null;

  if (phase === "pretest" || phase === "learn") {
    const w = bank.words[newItems[cursor].id];
    const next = () => {
      if (cursor + 1 < newItems.length) {
        setCursor(cursor + 1);
        setPhase("pretest");
      } else {
        setCursor(0);
        setPhase("practice");
      }
    };
    return (
      <Shell title={title} done={cursor} total={newItems.length} label={`Từ mới ${cursor + 1}/${newItems.length}`}>
        {phase === "pretest" ? (
          <Pretest
            key={`pre-${w.id}`}
            bank={bank}
            w={w}
            onDone={(ok) => {
              setPretest((m) => ({ ...m, [w.id]: ok }));
              setPhase("learn");
            }}
          />
        ) : (
          <LearnCard key={`learn-${w.id}`} w={w} guessed={pretest[w.id]} onNext={next} />
        )}
      </Shell>
    );
  }

  if (phase === "practice") {
    const remaining = items.filter((i) => i.step <= LAST);
    if (!remaining.length) {
      return (
        <Done
          bank={bank}
          items={items}
          deck={deck}
          onAgain={() => {
            setPhase("intro");
            setItems(null);
          }}
        />
      );
    }
    // lấy từ đầu hàng đợi, tránh lặp lại đúng từ vừa hỏi
    const live = queue.filter((id) => remaining.some((i) => i.id === id));
    const currentId = live.find((id) => id !== lastId.current) ?? live[0];
    const item = items.find((i) => i.id === currentId)!;
    const w = bank.words[item.id];
    const totalSteps = items.reduce((n, i) => n + (STEPS.length - (i.isNew ? 0 : 2)), 0);
    const doneSteps = items.reduce((n, i) => n + Math.min(STEPS.length, i.step) - (i.isNew ? 0 : 2), 0);

    const answer = (result: "correct" | "accent" | "gender" | "wrong") => {
      lastId.current = item.id;
      const ok = result === "correct" || result === "accent";
      setItems((prev) =>
        prev!.map((i) =>
          i.id !== item.id
            ? i
            : ok
              ? { ...i, step: i.step + 1 }
              : // sai: lùi một bậc (sai giống thì giữ nguyên bậc) và gặp lại sớm
                { ...i, step: result === "gender" ? i.step : Math.max(i.isNew ? 0 : 1, i.step - 1), errors: i.errors + 1 },
        ),
      );
      setQueue((q) => {
        const rest = q.filter((id) => id !== item.id);
        // đúng: giãn khoảng cách dần (gợi nhớ mở rộng); sai: gặp lại sau 2 lượt
        const gap = ok ? 2 + item.step : 2;
        rest.splice(Math.min(rest.length, gap), 0, item.id);
        return rest;
      });
    };

    return (
      <Shell title={title} done={doneSteps} total={totalSteps} label={STEPS[item.step].name} note={STEPS[item.step].note}>
        <Question key={`${item.id}-${item.step}-${item.errors}`} bank={bank} w={w} step={item.step} onAnswer={answer} />
      </Shell>
    );
  }

  return null;
}

/* ===================== Các màn hình ===================== */

function Shell({ title, done, total, label, note, children }: { title: string; done: number; total: number; label: string; note?: string; children: React.ReactNode }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  // mỗi câu mới: đưa thẻ về đầu màn hình (trên điện thoại phản hồi đẩy nội dung xuống dưới)
  useEffect(() => {
    if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [done, label]);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 text-sm font-semibold text-ink-soft">
        <Link href="/tu-vung" className="flex items-center gap-1 hover:text-ink" aria-label="Thoát phiên học">
          <X size={18} /> <span className="max-w-[45vw] truncate sm:max-w-none">{title}</span>
        </Link>
        <span className="chip bg-paper-2" title={note}>
          {label}
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full border-2 border-ink bg-paper-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-menthe transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      {note && <p className="mt-2 text-xs text-ink-soft">🧠 {note}</p>}
      <div className="sticker mt-4 bg-card p-5 sm:p-8">{children}</div>
    </div>
  );
}

function Intro({ deck, p, title, onStart }: { deck: Deck | "tu-kho"; p: ProgressState; title: string; onStart: () => void }) {
  const ids = deck === "tu-kho" ? [] : deck.words;
  const learned = ids.filter((id) => p.srs[id]).length;
  const fresh = ids.length - learned;
  return (
    <div className="sticker bg-card p-6 text-center sm:p-10">
      <div className="text-5xl">{deck === "tu-kho" ? "🩹" : "🧠"}</div>
      <h1 className="font-display mt-3 text-3xl font-extrabold">{title}</h1>
      {deck !== "tu-kho" && deck.titleFr && <p className="font-hand text-xl text-ink-soft">{deck.titleFr}</p>}
      {deck === "tu-kho" ? (
        <p className="mx-auto mt-3 max-w-md text-ink-soft">Những từ bạn đã quên từ 2 lần trở lên. Lần này hãy dừng lại ở mỗi từ, đọc mẹo nhớ hoặc tự đặt một mẹo cho mình.</p>
      ) : (
        <p className="mx-auto mt-3 max-w-md text-ink-soft">
          Đã học {learned}/{ids.length} từ.{" "}
          {fresh > 0 ? `Lượt này: ${Math.min(fresh, NEW_PER_SESSION)} từ mới + vài từ cũ đến hạn, khoảng 5–7 phút.` : "Bộ đã học hết — lượt này ôn lại các từ đến hạn hoặc còn yếu."}
        </p>
      )}
      <ol className="mx-auto mt-6 grid max-w-xl gap-2 text-left text-sm sm:grid-cols-2">
        {[
          ["🎯", "Đoán nghĩa trước khi học — đoán sai cũng giúp nhớ lâu hơn"],
          ["🎧", "Học từ bằng âm thanh, chữ, màu giống và câu ví dụ"],
          ["🔁", "Luyện xen kẽ 4 bậc: nhận biết → nghe → ngữ cảnh → tự viết"],
          ["📅", "Kết quả chuyển vào lịch ôn FSRS, hẹn đúng lúc sắp quên"],
        ].map(([e, t]) => (
          <li key={t} className="flex gap-2 rounded-xl bg-paper-2 p-3">
            <span>{e}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={onStart} className="btn btn-primary mt-8 w-full max-w-sm">
        Bắt đầu <ArrowRight size={18} />
      </button>
    </div>
  );
}

/** Đoán nghĩa trước khi được dạy (hiệu ứng tiền kiểm tra — Kornell, Hays & Bjork 2009) */
function Pretest({ bank, w, onDone }: { bank: VocabBank; w: Word; onDone: (ok: boolean) => void }) {
  const options = useMemo(() => shuffle([w, ...distractors(bank, w, (x) => shortVi(x.vi))]), [bank, w]);
  const [sel, setSel] = useState<string | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    playFrench(displayFr(w));
    return () => stopAudio();
  }, [w]);
  useEffect(() => {
    if (!sel) return;
    const t = setTimeout(() => doneRef.current(sel === w.id), 900);
    return () => clearTimeout(t);
  }, [sel, w.id]);
  useNumberKeys(options.length, (i) => !sel && setSel(options[i].id));
  return (
    <div className="text-center">
      <span className="chip bg-beurre-soft">🎯 Từ mới — đoán thử nghĩa</span>
      <div className="font-display mt-5 text-4xl font-extrabold sm:text-5xl">
        <WordFace w={w} />
      </div>
      <div className="mt-3 flex justify-center">
        <AudioButton text={displayFr(w)} showSlow />
      </div>
      <p className="mt-4 text-sm text-ink-soft">Chưa biết cũng không sao — cứ đoán, đoán sai cũng giúp bạn nhớ lâu hơn.</p>
      <div className="mt-5 grid gap-3 text-left sm:grid-cols-2">
        {options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className="choice flex items-center gap-3"
            disabled={Boolean(sel)}
            data-state={sel ? (o.id === w.id ? "correct" : o.id === sel ? "wrong" : undefined) : undefined}
            onClick={() => setSel(o.id)}
          >
            <KeyNum n={i + 1} />
            {shortVi(o.vi)}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => onDone(false)} disabled={Boolean(sel)} className="mt-4 text-sm font-semibold text-ink-soft underline underline-offset-4">
        Mình chịu, xem luôn
      </button>
    </div>
  );
}

/** Thẻ học: âm thanh + chữ + màu giống + ví dụ + mẹo nhớ (mã hoá kép — Paivio) */
function LearnCard({ w, guessed, onNext }: { w: Word; guessed?: boolean; onNext: () => void }) {
  const hint = genderHint(w);
  useEffect(() => {
    playFrench(displayFr(w));
    return () => stopAudio();
  }, [w]);
  useEnter(onNext);
  return (
    <div className="text-center">
      <span className={cn("chip", guessed ? "bg-menthe-soft" : "bg-paper-2")}>{guessed ? "✓ Bạn đoán đúng!" : "Ghi nhớ từ này"}</span>
      <div className="font-display mt-5 text-4xl font-extrabold sm:text-5xl">
        <WordFace w={w} />
      </div>
      <div className="mt-2 flex items-center justify-center gap-3 text-ink-soft">
        {w.ipa && <span>{w.ipa}</span>}
        <AudioButton text={displayFr(w)} showSlow size="sm" />
      </div>
      <div className="mt-4 text-2xl font-semibold">{w.vi}</div>
      {w.pos === "n" && w.gender && (
        <div className={cn("mx-auto mt-3 inline-block rounded-xl px-3 py-1.5 text-sm font-semibold", GENDER_BG[w.gender])}>
          Danh từ {GENDER_LABEL[w.gender]}
          {hint && (hint.exception ? ` — ngoại lệ: đuôi ${hint.label} thường là ${GENDER_LABEL[hint.g]}!` : ` — đuôi ${hint.label} thường là ${GENDER_LABEL[hint.g]}`)}
        </div>
      )}
      {w.ex && (
        <div className="mx-auto mt-5 flex max-w-lg items-start gap-3 rounded-2xl bg-paper-2 p-4 text-left">
          <AudioButton text={w.ex.fr} size="sm" />
          <div>
            <div className="font-semibold italic">{w.ex.fr}</div>
            <div className="text-sm text-ink-soft">{w.ex.vi}</div>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-lg">
        <MnemonicBox w={w} />
      </div>
      <button type="button" onClick={onNext} className="btn btn-primary mt-6 w-full max-w-sm">
        Đã nhớ, tiếp tục <ArrowRight size={18} />
      </button>
    </div>
  );
}

/** Một câu hỏi theo bậc */
function Question({ bank, w, step, onAnswer }: { bank: VocabBank; w: Word; step: number; onAnswer: (r: "correct" | "accent" | "gender" | "wrong") => void }) {
  const cloze = useMemo(() => clozeOf(w), [w]);
  if (step === LAST) return <Produce w={w} onAnswer={onAnswer} />;
  return <Choice bank={bank} w={w} step={step} cloze={step === 2 ? cloze : null} onAnswer={onAnswer} />;
}

function Choice({
  bank,
  w,
  step,
  cloze,
  onAnswer,
}: {
  bank: VocabBank;
  w: Word;
  step: number;
  cloze: ReturnType<typeof clozeOf>;
  onAnswer: (r: "correct" | "wrong") => void;
}) {
  // bậc 0: Pháp → nghĩa · bậc 1: nghe → chữ · bậc 2: câu có chỗ trống (hoặc nghĩa → Pháp)
  const showVi = step === 0;
  const options = useMemo(
    () =>
      shuffle([w, ...distractors(bank, w, (x) => (showVi ? shortVi(x.vi) : displayFr(x)))]).map((x) => ({
        id: x.id,
        text: showVi ? shortVi(x.vi) : cloze ? (x.id === w.id ? cloze.answer : displayFr(x).replace(/^(le|la|les|l')\s*/i, "")) : displayFr(x),
      })),
    [bank, w, showVi, cloze],
  );
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    if (step <= 1) playFrench(displayFr(w));
    return () => stopAudio();
  }, [w, step]);
  const ok = sel === w.id;
  useNumberKeys(options.length, (i) => {
    if (sel) return;
    setSel(options[i].id);
    if (step === 2) playFrench(w.ex?.fr ?? displayFr(w));
  });
  useEnter(() => sel && onAnswer(ok ? "correct" : "wrong"));

  return (
    <div>
      {step === 0 && (
        <div className="text-center">
          <div className="font-display text-4xl font-extrabold">
            <WordFace w={w} />
          </div>
          <div className="mt-3 flex justify-center">
            <AudioButton text={displayFr(w)} showSlow />
          </div>
          <p className="mt-3 text-sm text-ink-soft">Từ này nghĩa là gì?</p>
        </div>
      )}
      {step === 1 && (
        <div className="text-center">
          <AudioButton text={displayFr(w)} size="lg" showSlow label="Nghe lại" />
          <p className="mt-3 text-sm text-ink-soft">Bạn nghe thấy từ nào?</p>
        </div>
      )}
      {step === 2 &&
        (cloze ? (
          <div className="text-center">
            <p className="font-display text-2xl font-extrabold leading-relaxed">
              {cloze.before}
              <span className="mx-1 inline-block min-w-16 border-b-[3px] border-ink">{sel ? cloze.answer : " "}</span>
              {cloze.after}
            </p>
            <p className="mt-2 text-ink-soft">{w.ex?.vi}</p>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-sm text-ink-soft">Từ tiếng Pháp nào có nghĩa là</p>
            <p className="font-display mt-1 text-3xl font-extrabold">{shortVi(w.vi)}</p>
          </div>
        ))}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {options.map((o, i) => (
          <button
            key={o.id}
            type="button"
            className="choice flex items-center gap-3"
            disabled={Boolean(sel)}
            data-state={sel ? (o.id === w.id ? "correct" : o.id === sel ? "wrong" : undefined) : undefined}
            onClick={() => {
              setSel(o.id);
              if (step === 2) playFrench(w.ex?.fr ?? displayFr(w));
            }}
          >
            <KeyNum n={i + 1} />
            <span lang={showVi ? "vi" : "fr"}>{o.text}</span>
          </button>
        ))}
      </div>
      {sel && <Feedback ok={ok} w={w} onContinue={() => onAnswer(ok ? "correct" : "wrong")} />}
    </div>
  );
}

/** Bậc cuối: nhìn nghĩa, tự gõ từ tiếng Pháp */
function Produce({ w, onAnswer }: { w: Word; onAnswer: (r: "correct" | "accent" | "gender" | "wrong") => void }) {
  const [text, setText] = useState("");
  const [verdict, setVerdict] = useState<ReturnType<typeof checkWord> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const check = () => {
    if (!text.trim() || verdict) return;
    const v = checkWord(text, w);
    setVerdict(v);
    playFrench(displayFr(w));
  };
  useEnter(() => verdict && onAnswer(verdict));
  const noun = w.pos === "n" && w.gender;
  return (
    <div className="text-center">
      <p className="text-sm text-ink-soft">Viết bằng tiếng Pháp{noun ? " (kèm le / la nếu nhớ)" : ""}</p>
      <p className="font-display mt-1 text-3xl font-extrabold">{shortVi(w.vi)}</p>
      <form
        className="mx-auto mt-5 max-w-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!verdict) check();
        }}
      >
        <input
          ref={inputRef}
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={Boolean(verdict)}
          lang="fr"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Từ tiếng Pháp"
          placeholder="Gõ từ…"
          className={cn(
            "w-full rounded-2xl border-[2.5px] border-ink bg-paper px-4 py-3 text-center text-xl font-semibold outline-none focus:ring-4 focus:ring-bleu/30",
            verdict === "correct" && "bg-menthe-soft",
            (verdict === "accent" || verdict === "gender") && "bg-beurre-soft",
            verdict === "wrong" && "bg-rouge-soft",
          )}
        />
        <div className="flex justify-center">
          <AccentKeys
            disabled={Boolean(verdict)}
            onKey={(k) => {
              setText((t) => t + k);
              inputRef.current?.focus();
            }}
          />
        </div>
        {!verdict && (
          <button type="submit" disabled={!text.trim()} className="btn btn-primary mt-5 w-full">
            Kiểm tra
          </button>
        )}
      </form>
      {verdict && (
        <Feedback
          ok={verdict === "correct" || verdict === "accent"}
          note={verdict === "accent" ? "Gần đúng — để ý dấu nhé." : verdict === "gender" ? `Đúng từ nhưng sai giống: là ${GENDER_LABEL[w.gender!]}.` : undefined}
          w={w}
          showMnemonic={verdict === "wrong"}
          onContinue={() => onAnswer(verdict)}
        />
      )}
    </div>
  );
}

function Feedback({ ok, w, note, showMnemonic, onContinue }: { ok: boolean; w: Word; note?: string; showMnemonic?: boolean; onContinue: () => void }) {
  return (
    <div className={cn("animate-pop mt-5 rounded-2xl border-2 border-ink p-4 text-left", ok && !note ? "bg-menthe-soft" : ok ? "bg-beurre-soft" : "bg-rouge-soft")}>
      <div className="flex items-start gap-3">
        <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink text-white", ok ? "bg-menthe" : "bg-rouge")}>
          {ok ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}
        </span>
        <div className="flex-1">
          <div className="font-bold">{note ?? (ok ? "Chính xác!" : "Chưa đúng — gặp lại từ này sau ít phút.")}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-display text-xl font-extrabold">
              <WordFace w={w} />
            </span>
            <AudioButton text={displayFr(w)} size="sm" />
            <span className="text-ink-soft">— {w.vi}</span>
          </div>
        </div>
      </div>
      {showMnemonic && <MnemonicBox w={w} open />}
      <button type="button" onClick={onContinue} className="btn btn-primary mt-4 w-full" autoFocus>
        Tiếp tục <ArrowRight size={18} />
      </button>
    </div>
  );
}

function Done({ bank, items, deck, onAgain }: { bank: VocabBank; items: Item[]; deck: Deck | "tu-kho"; onAgain: () => void }) {
  const saved = useRef(false);
  const [earned, setEarned] = useState(0);
  useEffect(() => {
    if (saved.current) return;
    saved.current = true;
    const before = progress.get().xp;
    const fresh = items.filter((i) => i.isNew).map((i) => bank.words[i.id]);
    progress.addCards(fresh.map((w) => ({ fr: w.fr, vi: w.vi, ipa: w.ipa, source: deck === "tu-kho" ? "tu-vung" : deck.id })));
    for (const i of items) progress.reviewCard(i.id, gradeFrom(i.errors));
    setEarned(progress.get().xp - before);
  }, [bank, items, deck]);

  const p = useProgress();
  const perfect = items.filter((i) => i.errors === 0).length;
  const hard = items.filter((i) => i.errors >= 2);
  const nextDeck =
    deck !== "tu-kho" && !deck.words.some((id) => !p.srs[id]) ? bank.decks[bank.decks.findIndex((d) => d.id === deck.id) + 1] : undefined;
  const more = deck !== "tu-kho" && deck.words.some((id) => !p.srs[id]);

  return (
    <div className="sticker animate-pop bg-card p-6 text-center sm:p-10">
      <div className="text-5xl">🌟</div>
      <h2 className="font-display mt-2 text-3xl font-extrabold">Xong lượt học!</h2>
      <p className="mt-2 text-ink-soft">
        {items.length} từ · {perfect} từ đúng ngay từ đầu · +{earned} XP
      </p>
      <ul className="mx-auto mt-6 grid max-w-xl gap-2 text-left sm:grid-cols-2">
        {items.map((i) => {
          const w = bank.words[i.id];
          return (
            <li key={i.id} className={cn("flex items-center gap-2 rounded-xl border-2 px-3 py-2", i.errors === 0 ? "border-menthe/50" : i.errors === 1 ? "border-beurre" : "border-rouge/60")}>
              <AudioButton text={displayFr(w)} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  <WordFace w={w} />
                </span>
                <span className="block truncate text-xs text-ink-soft">{w.vi}</span>
              </span>
              <span className="text-xs font-bold text-ink-soft">{i.errors === 0 ? "✓" : `${i.errors} lần sai`}</span>
            </li>
          );
        })}
      </ul>
      <p className="mx-auto mt-5 max-w-md text-sm text-ink-soft">
        📅 Các từ đã vào lịch ôn FSRS{hard.length ? ` — ${hard.length} từ khó sẽ quay lại sớm hơn` : ""}. Ôn đúng hẹn ở trang Ôn tập để nhớ lâu.
      </p>
      <div className="mx-auto mt-6 grid max-w-md gap-3">
        {more && (
          <button type="button" onClick={onAgain} className="btn btn-primary">
            <RotateCcw size={17} /> Học tiếp {NEW_PER_SESSION} từ mới của bộ này
          </button>
        )}
        {nextDeck && (
          <Link href={`/tu-vung/hoc?bo=${encodeURIComponent(nextDeck.id)}`} className="btn btn-primary">
            Bộ tiếp theo: {nextDeck.title} <ArrowRight size={17} />
          </Link>
        )}
        <Link href="/tu-vung" className="btn btn-ghost">
          Về trang Từ vựng
        </Link>
      </div>
    </div>
  );
}

/* ===================== Tiện ích ===================== */

function KeyNum({ n }: { n: number }) {
  return <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink/40 text-sm font-bold text-ink-soft">{n}</span>;
}

/** Phím 1–4 để chọn đáp án */
function useNumberKeys(count: number, onPick: (i: number) => void) {
  const ref = useRef(onPick);
  ref.current = onPick;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= count) ref.current(n - 1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [count]);
}

/** Phím Enter để đi tiếp */
function useEnter(onEnter: () => void) {
  const ref = useRef(onEnter);
  ref.current = onEnter;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.target instanceof HTMLTextAreaElement) return;
      if (e.target instanceof HTMLButtonElement) return;
      if (e.target instanceof HTMLInputElement && !e.target.disabled) return;
      e.preventDefault();
      ref.current();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
}
