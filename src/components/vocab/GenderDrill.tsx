"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, RotateCcw } from "lucide-react";
import { progress, useProgress } from "@/lib/progress/store";
import { bareNoun, displayFr, genderHint, genderTrainable, shortVi, type Word } from "@/lib/vocab/words";
import { playFrench } from "@/lib/audio/player";
import { AudioButton } from "@/components/ui/AudioButton";
import { cn, LEVEL_LABEL } from "@/lib/utils";
import { useVocabBank } from "./useBank";
import { GENDER_LABEL, WordFace } from "./WordFace";

const ROUND = 20;
const LEVELS = ["all", "a1", "a2", "b1", "b2"] as const;
type Scope = (typeof LEVELS)[number];

type Answer = { w: Word; picked: "m" | "f" };

/**
 * Luyện giống danh từ: trả lời nhanh le hay la. Sau mỗi câu hiện quy tắc đuôi từ
 * (người bản xứ đoán giống chủ yếu nhờ đuôi từ — Tucker, Lambert & Rigault 1977) và đánh dấu ngoại lệ.
 */
export function GenderDrill() {
  const { bank, error } = useVocabBank();
  const p = useProgress();
  const [scope, setScope] = useState<Scope>("all");
  const [onlyLearned, setOnlyLearned] = useState(false);
  const [round, setRound] = useState<Word[] | null>(null);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<"m" | "f" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pool = bank
    ? Object.values(bank.words).filter((w) => genderTrainable(w) && (scope === "all" || w.level === scope) && (!onlyLearned || p.srs[w.id]))
    : [];

  const start = () => {
    setRound([...pool].sort(() => Math.random() - 0.5).slice(0, ROUND));
    setI(0);
    setAnswers([]);
    setPicked(null);
  };

  const w = round?.[i];
  const next = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setPicked(null);
    setI((n) => n + 1);
  }, []);

  const pick = useCallback(
    (g: "m" | "f") => {
      if (!w || picked) return;
      setPicked(g);
      setAnswers((a) => [...a, { w, picked: g }]);
      playFrench(displayFr(w));
      // đúng thì tự sang câu sau cho nhịp nhanh; sai thì dừng lại để đọc quy tắc
      if (g === w.gender) timer.current = setTimeout(next, 1100);
    },
    [w, picked, next],
  );

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!w) return;
      if (e.key === "ArrowLeft") pick("m");
      else if (e.key === "ArrowRight") pick("f");
      else if (e.key === "Enter" && picked) next();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [w, picked, pick, next]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const finished = round && i >= round.length;
  const correct = answers.filter((a) => a.picked === a.w.gender).length;
  const awarded = useRef(false);
  useEffect(() => {
    if (finished && !awarded.current) {
      awarded.current = true;
      progress.addXp(Math.round(correct / 2));
    }
    if (!finished) awarded.current = false;
  }, [finished, correct]);

  if (error) return <p className="text-rouge">Không tải được danh sách từ. Thử tải lại trang.</p>;
  if (!bank)
    return (
      <div className="flex items-center gap-2 text-ink-soft">
        <Loader2 className="animate-spin" size={18} /> Đang tải từ vựng…
      </div>
    );

  if (!round) {
    return (
      <div className="sticker bg-card p-6 sm:p-8">
        <fieldset>
          <legend className="font-display text-lg font-extrabold">Chọn từ để luyện</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                aria-pressed={scope === lv}
                onClick={() => setScope(lv)}
                className={cn("chip", scope === lv ? "bg-ink text-paper" : "bg-paper-2 hover:bg-bleu-soft")}
              >
                {lv === "all" ? "Tất cả cấp" : LEVEL_LABEL[lv]}
              </button>
            ))}
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={onlyLearned} onChange={(e) => setOnlyLearned(e.target.checked)} className="h-4 w-4 accent-[var(--bleu)]" />
            Chỉ những từ mình đã học
          </label>
        </fieldset>
        <p className="mt-4 text-sm text-ink-soft">
          {pool.length} danh từ phù hợp · mỗi lượt {Math.min(ROUND, pool.length)} từ. Phím tắt: ← le · → la.
        </p>
        <button type="button" onClick={start} disabled={pool.length < 4} className="btn btn-primary mt-5 w-full">
          Bắt đầu <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  if (finished) {
    const wrong = answers.filter((a) => a.picked !== a.w.gender);
    return (
      <div className="sticker animate-pop bg-card p-6 text-center sm:p-10">
        <div className="text-5xl">{correct / answers.length >= 0.8 ? "🏆" : "💪"}</div>
        <h2 className="font-display mt-2 text-3xl font-extrabold">
          {correct}/{answers.length} đúng
        </h2>
        <p className="mt-1 text-ink-soft">+{Math.round(correct / 2)} XP</p>
        {wrong.length > 0 && (
          <>
            <h3 className="font-display mt-6 text-lg font-extrabold">Cần nhớ lại</h3>
            <ul className="mx-auto mt-3 grid max-w-lg gap-2 text-left sm:grid-cols-2">
              {wrong.map(({ w }) => {
                const h = genderHint(w);
                return (
                  <li key={w.id} className="rounded-xl border-2 border-rouge/50 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <AudioButton text={displayFr(w)} size="sm" />
                      <span className="font-semibold">
                        <WordFace w={w} />
                      </span>
                    </div>
                    <div className="text-xs text-ink-soft">
                      {w.vi}
                      {h && (h.exception ? ` · ngoại lệ của đuôi ${h.label}` : ` · đuôi ${h.label} → ${GENDER_LABEL[h.g]}`)}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <div className="mx-auto mt-6 grid max-w-sm gap-3">
          <button type="button" onClick={start} className="btn btn-primary">
            <RotateCcw size={17} /> Lượt mới
          </button>
          <button type="button" onClick={() => setRound(null)} className="btn btn-ghost">
            Đổi phạm vi
          </button>
          <Link href="/tu-vung" className="text-sm font-semibold text-ink-soft underline underline-offset-4">
            Về trang Từ vựng
          </Link>
        </div>
      </div>
    );
  }

  const hint = picked && w ? genderHint(w) : null;
  const ok = picked === w?.gender;
  return (
    <div>
      <div className="mb-3 flex justify-between text-sm font-semibold text-ink-soft">
        <span>
          Câu {i + 1}/{round.length}
        </span>
        <span>{correct} đúng</span>
      </div>
      <div className="sticker bg-card p-6 text-center sm:p-10">
        <div className="font-display text-5xl font-extrabold sm:text-6xl" lang="fr">
          {picked && w ? <WordFace w={w} /> : bareNoun(w!.fr)}
        </div>
        <div className="mt-2 text-ink-soft">{shortVi(w!.vi)}</div>
        <div className="mt-8 grid grid-cols-2 gap-4">
          {(["m", "f"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => pick(g)}
              disabled={Boolean(picked)}
              className={cn(
                "font-display rounded-2xl border-[3px] border-ink py-5 text-3xl font-extrabold shadow-[0_5px_0_0_var(--ink)] transition active:translate-y-[3px] active:shadow-none disabled:active:translate-y-0",
                g === "m" ? "bg-bleu text-white" : "bg-rouge text-white",
                picked && g !== w!.gender && "opacity-35",
                picked === g && g !== w!.gender && "opacity-100 ring-4 ring-ink/40",
              )}
            >
              {g === "m" ? "le" : "la"}
              <span className="block text-xs font-semibold opacity-80">{g === "m" ? "giống đực · ←" : "giống cái · →"}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 min-h-[3.5rem]" aria-live="polite">
          {picked && (
            <div className={cn("animate-pop rounded-xl px-4 py-2 text-sm font-semibold", ok ? "bg-menthe-soft" : "bg-rouge-soft")}>
              {ok ? "✓ Đúng! " : `✗ Là ${GENDER_LABEL[w!.gender!]}. `}
              {hint
                ? hint.exception
                  ? `Ngoại lệ: đuôi ${hint.label} thường là ${GENDER_LABEL[hint.g]}, nhưng từ này thì không — đáng ghi nhớ riêng!`
                  : `Mẹo: đuôi ${hint.label} thường là ${GENDER_LABEL[hint.g]}.`
                : "Từ này không theo quy tắc đuôi nào — nhớ cả cụm có mạo từ."}
            </div>
          )}
        </div>
        {picked && !ok && (
          <button type="button" onClick={next} className="btn btn-primary mt-4 w-full max-w-sm" autoFocus>
            Tiếp tục <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
