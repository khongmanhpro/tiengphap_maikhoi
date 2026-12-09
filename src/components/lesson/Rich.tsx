import { Fragment } from "react";
import { SayChip } from "@/components/ui/SayChip";
import { splitChip } from "@/lib/audio/hash";

/**
 * Hiển thị văn bản có định dạng đơn giản:
 * - **in đậm**
 * - {{từ tiếng Pháp}} → chip bấm để nghe; {{hiển thị|câu đọc}} khi cần đọc khác chữ hiển thị
 */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\{\{[^}]+\}\})/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**"))
          return (
            <strong key={i} className="rounded bg-beurre-soft px-1 font-bold text-ink">
              {p.slice(2, -2)}
            </strong>
          );
        if (p.startsWith("{{") && p.endsWith("}}")) {
          const { shown, speech } = splitChip(p.slice(2, -2));
          return <SayChip key={i} text={shown} speech={speech} />;
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}
