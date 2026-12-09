"use client";

import { useEffect, useState } from "react";
import type { VocabBank } from "@/lib/vocab/words";

let cached: VocabBank | null = null;
let pending: Promise<VocabBank> | null = null;

/** Tải ngân hàng từ (JSON tĩnh) một lần cho cả phiên duyệt */
export function useVocabBank() {
  const [bank, setBank] = useState<VocabBank | null>(cached);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (cached) return;
    pending ??= fetch("/du-lieu/tu-vung.json").then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<VocabBank>;
    });
    pending
      .then((b) => {
        cached = b;
        setBank(b);
      })
      .catch(() => {
        pending = null;
        setError(true);
      });
  }, []);
  return { bank, error };
}
