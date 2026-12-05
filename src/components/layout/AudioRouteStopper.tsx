"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { stopAudio } from "@/lib/audio/player";

/** Dừng mọi âm thanh đang phát khi chuyển trang (speechSynthesis không tự dừng khi điều hướng phía client). */
export function AudioRouteStopper() {
  const path = usePathname();
  useEffect(() => () => stopAudio(), [path]);
  return null;
}
