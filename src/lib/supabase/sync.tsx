"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, supabaseEnabled } from "./client";
import { mergeProgress, progress } from "@/lib/progress/store";
import type { ProgressState } from "@/lib/progress/types";

type AuthCtx = {
  enabled: boolean;
  user: User | null;
  syncing: boolean;
  /** Thông báo lỗi đồng bộ gần nhất (null nếu ổn) */
  syncError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
  enabled: false,
  user: null,
  syncing: false,
  syncError: null,
  signIn: async () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(Ctx);

/** Đăng nhập Google tuỳ chọn + đồng bộ tiến độ lên Supabase. */
export function AuthSyncProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const ready = useRef(false);
  const pulling = useRef(false);
  const pullRef = useRef<((u: User) => Promise<void>) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;

    const pull = async (u: User) => {
      if (pulling.current) return;
      pulling.current = true;
      setSyncing(true);
      try {
        const { data, error } = await sb.from("user_progress").select("data").eq("user_id", u.id).maybeSingle();
        if (error) throw error;
        const remote = data?.data as ProgressState | undefined;
        const merged = remote && remote.version ? mergeProgress(progress.get(), remote) : progress.get();
        progress.replace(merged);
        const { error: upErr } = await sb.from("user_progress").upsert({ user_id: u.id, data: progress.get(), updated_at: new Date().toISOString() });
        if (upErr) throw upErr;
        ready.current = true;
        setSyncError(null);
      } catch (e) {
        console.error("Đồng bộ tiến độ thất bại", e);
        setSyncError("Chưa đồng bộ được tiến độ lên tài khoản. Tiến độ vẫn được lưu trên máy này.");
      } finally {
        pulling.current = false;
        setSyncing(false);
      }
    };

    pullRef.current = pull;

    sb.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user);
        pull(data.user);
      }
    });

    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (event === "SIGNED_IN" && u && !ready.current) pull(u);
      if (event === "SIGNED_OUT") ready.current = false;
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Đẩy thay đổi lên máy chủ (gom lại 2 giây)
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user) return;
    return progress.subscribe(() => {
      // Chưa gộp được với dữ liệu trên tài khoản → thử gộp lại, không ghi đè dữ liệu máy chủ
      if (!ready.current) {
        pullRef.current?.(user);
        return;
      }
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        const { error } = await sb.from("user_progress").upsert({ user_id: user.id, data: progress.get(), updated_at: new Date().toISOString() });
        if (error) {
          console.error("Lưu tiến độ lên tài khoản thất bại", error);
          setSyncError("Lần lưu gần nhất lên tài khoản bị lỗi. Tiến độ vẫn được lưu trên máy này.");
        } else setSyncError(null);
      }, 2000);
    });
  }, [user]);

  const signIn = async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname)}` },
    });
  };

  const signOut = async () => {
    await getSupabase()?.auth.signOut();
    setUser(null);
  };

  return <Ctx.Provider value={{ enabled: supabaseEnabled, user, syncing, syncError, signIn, signOut }}>{children}</Ctx.Provider>;
}
