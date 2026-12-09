import { bareNoun, displayFr, hasArticle, type Word } from "@/lib/vocab/words";
import { cn } from "@/lib/utils";

/** Màu cố định cho giống: xanh = giống đực, đỏ = giống cái (mã hoá kép chữ + màu) */
export const GENDER_TEXT = { m: "text-bleu", f: "text-rouge" } as const;
export const GENDER_BG = { m: "bg-bleu-soft", f: "bg-rouge-soft" } as const;
export const GENDER_LABEL = { m: "giống đực", f: "giống cái" } as const;

/** Từ tiếng Pháp, mạo từ tô màu theo giống */
export function WordFace({ w, className }: { w: Word; className?: string }) {
  const shown = displayFr(w);
  if (w.pos === "n" && w.gender && hasArticle(shown)) {
    const bare = bareNoun(shown);
    const art = shown.slice(0, shown.length - bare.length);
    return (
      <span className={className}>
        <span className={cn(GENDER_TEXT[w.gender])}>{art}</span>
        {bare}
      </span>
    );
  }
  return <span className={cn(w.gender && GENDER_TEXT[w.gender], className)}>{shown}</span>;
}
