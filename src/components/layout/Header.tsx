"use client";

import Link from "next/link";
import { SearchButton } from "@/components/search/SearchDialog";
import { usePathname } from "next/navigation";
import { Flame, Star, Map, Layers, Mic, ClipboardCheck, BookOpen, User, Languages } from "lucide-react";
import { Logo } from "./Logo";
import { dueCards, dueReverse, useProgress } from "@/lib/progress/store";
import { cn } from "@/lib/utils";

export const NAV = [
  { href: "/lo-trinh", label: "Lộ trình", icon: Map },
  { href: "/on-tap", label: "Ôn tập", icon: Layers },
  { href: "/tu-vung", label: "Từ vựng", icon: Languages },
  { href: "/phat-am", label: "Phát âm", icon: Mic },
  { href: "/luyen-thi", label: "Luyện thi", icon: ClipboardCheck },
  { href: "/cam-nang", label: "Cẩm nang", icon: BookOpen },
];

export function Header() {
  const path = usePathname();
  const p = useProgress();
  const due = dueCards(p).length + dueReverse(p).length;

  return (
    <>
      <header className="sticky top-0 z-40 border-b-[2.5px] border-ink bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
            {NAV.map((n) => {
              const active = path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-[15px] font-semibold transition hover:bg-paper-2",
                    active && "bg-ink text-paper hover:bg-ink",
                  )}
                >
                  {n.label}
                  {n.href === "/on-tap" && due > 0 && (
                    <span className="absolute -right-1 -top-1 min-w-5 rounded-full border-2 border-ink bg-rouge px-1 text-center text-[11px] font-bold leading-4 text-white">
                      {due > 99 ? "99+" : due}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <SearchButton />
            <Link href="/ca-nhan" className="chip bg-beurre-soft" title="Chuỗi ngày học">
              <Flame size={15} className={p.streak.current > 0 ? "text-rouge" : "text-ink-soft"} fill={p.streak.current > 0 ? "currentColor" : "none"} />
              {p.streak.current}
            </Link>
            <Link href="/ca-nhan" className="chip hidden bg-bleu-soft sm:inline-flex" title="Điểm kinh nghiệm">
              <Star size={15} className="text-bleu" fill="currentColor" />
              {p.xp} XP
            </Link>
            <Link
              href="/ca-nhan"
              aria-label="Trang cá nhân"
              className={cn(
                "hidden h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-card md:inline-flex",
                path.startsWith("/ca-nhan") && "bg-ink text-paper",
              )}
            >
              <User size={17} />
            </Link>
          </div>
        </div>
      </header>

      {/* Thanh điều hướng dưới cho điện thoại */}
      <nav
        aria-label="Điều hướng"
        className="fixed inset-x-0 bottom-0 z-40 border-t-[2.5px] border-ink bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-6">
          {NAV.map((n) => {
            const active = path.startsWith(n.href);
            const Icon = n.icon;
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", active ? "text-bleu" : "text-ink-soft")}
                >
                  <Icon size={22} strokeWidth={active ? 2.6 : 2} />
                  {n.label}
                  {n.href === "/on-tap" && due > 0 && (
                    <span className="absolute right-[22%] top-1 h-2.5 w-2.5 rounded-full border border-ink bg-rouge" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
