"use client";

import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useVocabBank } from "./useBank";
import { SmartSession } from "./SmartSession";

export function SessionLoader() {
  const deckId = useSearchParams().get("bo") ?? "";
  const { bank, error } = useVocabBank();
  if (error) return <p className="text-rouge">Không tải được danh sách từ. Thử tải lại trang.</p>;
  if (!bank)
    return (
      <div className="flex items-center gap-2 text-ink-soft">
        <Loader2 className="animate-spin" size={18} /> Đang chuẩn bị phiên học…
      </div>
    );
  return <SmartSession key={deckId} bank={bank} deckId={deckId} />;
}
