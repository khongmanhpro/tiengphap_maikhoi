"use client";

import { useEffect, useState } from "react";
import { progress } from "@/lib/progress/store";
import { BADGES } from "@/lib/progress/badges";

/** Hiện thông báo khi đạt huy hiệu mới */
export function BadgeToast() {
  const [queue, setQueue] = useState<string[]>([]);

  useEffect(() => {
    return progress.subscribe(() => {
      const got = progress.takeNewBadges();
      if (got.length) setQueue((q) => [...q, ...got]);
    });
  }, []);

  useEffect(() => {
    if (!queue.length) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 3800);
    return () => clearTimeout(t);
  }, [queue]);

  const badge = BADGES.find((b) => b.id === queue[0]);
  if (!badge) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8">
      <div key={badge.id} className="sticker animate-pop flex items-center gap-3 bg-beurre-soft px-5 py-3">
        <span className="text-3xl">{badge.emoji}</span>
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Huy hiệu mới!</div>
          <div className="font-display text-lg font-extrabold leading-tight">{badge.name}</div>
          <div className="text-sm text-ink-soft">{badge.description}</div>
        </div>
      </div>
    </div>
  );
}
