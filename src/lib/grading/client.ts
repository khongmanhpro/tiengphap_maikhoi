"use client";

import { useEffect, useState } from "react";
import type { GradeResult } from "./types";

type Status = { enabled: boolean; remaining: number };

let cached: Promise<Status> | null = null;

function fetchStatus(): Promise<Status> {
  return (cached ??= fetch("/api/grade", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Status>) : { enabled: false, remaining: 0 }))
    .catch(() => ({ enabled: false, remaining: 0 })));
}

/** Máy chủ có bật AI chấm không (hỏi một lần cho cả trang) */
export function useAiGrading() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    let alive = true;
    fetchStatus().then((s) => alive && setStatus(s));
    return () => {
      alive = false;
    };
  }, []);
  return {
    status,
    /** Cập nhật số lượt còn lại sau mỗi lần chấm */
    setRemaining(remaining: number) {
      setStatus((s) => (s ? { ...s, remaining } : s));
      cached = Promise.resolve({ enabled: true, remaining });
    },
  };
}

export async function requestGrade(taskId: string, text: string): Promise<{ result: GradeResult; remaining: number }> {
  const r = await fetch("/api/grade", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taskId, text }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error ?? "Có lỗi khi chấm bài.");
  return data;
}
