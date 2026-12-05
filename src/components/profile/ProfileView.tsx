"use client";

import { useSearchParams } from "next/navigation";
import { Flame, LogOut, Star, Trophy } from "lucide-react";
import { progress, useProgress } from "@/lib/progress/store";
import { BADGES } from "@/lib/progress/badges";
import { useAuth } from "@/lib/supabase/sync";
import { cn, LEVEL_LABEL, todayKey } from "@/lib/utils";

const GOALS = [
  { xp: 20, label: "Thư giãn", note: "~5 phút/ngày" },
  { xp: 50, label: "Đều đặn", note: "~15 phút/ngày" },
  { xp: 100, label: "Nghiêm túc", note: "~30 phút/ngày" },
  { xp: 200, label: "Chiến binh du học", note: "~1 giờ/ngày" },
];

export function ProfileView() {
  const p = useProgress();
  const auth = useAuth();
  const params = useSearchParams();
  const loginError = params.get("loi") === "dang-nhap";

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = todayKey(d);
    return { key, label: d.toLocaleDateString("vi-VN", { weekday: "short" }), xp: p.xpByDay[key] ?? 0 };
  });
  const maxXp = Math.max(p.dailyGoal, ...days.map((d) => d.xp));
  const lessonsDone = Object.keys(p.lessons).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold">{auth.user ? `Chào ${auth.user.user_metadata?.name?.split(" ").pop() ?? "bạn"}!` : "Hành trình của bạn"}</h1>
          <p className="text-ink-soft">
            {p.placement ? `Trình độ khởi điểm: ${p.placement.level === "zero" ? "mới bắt đầu" : LEVEL_LABEL[p.placement.level]}` : "Tiến độ được lưu trên trình duyệt này."}
          </p>
        </div>
        <AccountBox />
      </div>
      {loginError && <p className="mt-3 rounded-xl border-2 border-rouge bg-rouge-soft p-3 text-sm font-semibold">Đăng nhập chưa thành công. Vui lòng thử lại.</p>}

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Flame className="text-rouge" fill="currentColor" />} value={p.streak.current} label="ngày liên tiếp" cls="bg-rouge-soft" />
        <Stat icon={<Trophy className="text-ink" />} value={p.streak.longest} label="chuỗi dài nhất" cls="bg-beurre-soft" />
        <Stat icon={<Star className="text-bleu" fill="currentColor" />} value={p.xp} label="tổng XP" cls="bg-bleu-soft" />
        <Stat icon={<span className="text-lg">📚</span>} value={lessonsDone} label="bài đã học" cls="bg-menthe-soft" />
      </div>

      <section className="sticker mt-8 bg-card p-5 sm:p-6">
        <h2 className="font-display text-xl font-extrabold">7 ngày qua</h2>
        <div className="mt-5 flex h-40 items-end gap-2 sm:gap-4">
          {days.map((d) => (
            <div key={d.key} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="text-xs font-bold text-ink-soft">{d.xp || ""}</span>
              <div
                className={cn("w-full rounded-t-lg border-2 border-ink", d.xp >= p.dailyGoal ? "bg-menthe" : d.xp ? "bg-beurre" : "bg-paper-2")}
                style={{ height: `${Math.max(6, (d.xp / maxXp) * 110)}px` }}
                title={`${d.xp} XP`}
              />
              <span className={cn("text-xs font-semibold", d.key === todayKey() ? "text-ink" : "text-ink-soft")}>{d.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink-soft">Cột xanh = đạt mục tiêu {p.dailyGoal} XP trong ngày.</p>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-extrabold">Mục tiêu mỗi ngày</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {GOALS.map((g) => (
            <button
              key={g.xp}
              type="button"
              onClick={() => progress.setDailyGoal(g.xp)}
              className="choice text-center"
              data-state={p.dailyGoal === g.xp ? "selected" : undefined}
            >
              <div className="font-display text-lg font-extrabold">{g.xp} XP</div>
              <div className="text-sm">{g.label}</div>
              <div className="text-xs font-normal text-ink-soft">{g.note}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-extrabold">
          Huy hiệu <span className="text-base font-semibold text-ink-soft">({Object.keys(p.badges).length}/{BADGES.length})</span>
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {BADGES.map((b) => {
            const got = Boolean(p.badges[b.id]);
            return (
              <li key={b.id} className={cn("rounded-2xl border-[2.5px] p-4 text-center", got ? "sticker-sm border-ink bg-beurre-soft" : "border-dashed border-ink/30 opacity-60")}>
                <div className={cn("text-4xl", !got && "grayscale")}>{b.emoji}</div>
                <div className="font-display mt-1 font-extrabold">{b.name}</div>
                <div className="text-xs text-ink-soft">{b.description}</div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-12 border-t-2 border-dashed border-ink/20 pt-6">
        <button
          type="button"
          className="text-sm font-semibold text-ink-soft underline underline-offset-4 hover:text-rouge"
          onClick={() => {
            if (window.confirm("Xoá toàn bộ tiến độ trên trình duyệt này? Thao tác không thể hoàn tác.")) progress.reset();
          }}
        >
          Xoá tiến độ trên máy này
        </button>
      </div>
    </div>
  );
}

function AccountBox() {
  const auth = useAuth();
  if (!auth.enabled) {
    return <p className="max-w-xs text-sm text-ink-soft">Đăng nhập để đồng bộ nhiều thiết bị sẽ có khi website được cấu hình Supabase.</p>;
  }
  if (auth.user) {
    return (
      <div className="sticker-sm flex items-center gap-3 bg-card px-4 py-2.5">
        <div className="text-sm">
          <div className="font-semibold">{auth.user.email}</div>
          <div className={auth.syncError ? "font-semibold text-rouge" : "text-ink-soft"}>
            {auth.syncing ? "Đang đồng bộ…" : auth.syncError ? `⚠ ${auth.syncError}` : "✓ Đã đồng bộ tiến độ"}
          </div>
        </div>
        <button type="button" onClick={auth.signOut} aria-label="Đăng xuất" className="rounded-full p-2 hover:bg-paper-2">
          <LogOut size={18} />
        </button>
      </div>
    );
  }
  return (
    <div className="text-right">
      <button type="button" onClick={auth.signIn} className="btn btn-ghost">
        <GoogleIcon /> Đăng nhập bằng Google
      </button>
      <p className="mt-1.5 text-xs text-ink-soft">Lưu tiến độ, học tiếp trên mọi thiết bị</p>
    </div>
  );
}

function Stat({ icon, value, label, cls }: { icon: React.ReactNode; value: number; label: string; cls: string }) {
  return (
    <div className={`sticker-sm ${cls} p-4`}>
      {icon}
      <div className="font-display mt-1 text-3xl font-extrabold">{value}</div>
      <div className="text-sm text-ink-soft">{label}</div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
