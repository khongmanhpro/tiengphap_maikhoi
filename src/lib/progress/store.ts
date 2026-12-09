"use client";

import { useSyncExternalStore } from "react";
import { createEmptyCard, fsrs, type Card, type Grade } from "ts-fsrs";
import { todayKey } from "@/lib/utils";
import { BADGES } from "./badges";
import { EMPTY_PROGRESS, type MistakeEntry, type ProductionScore, type ProgressState, type SrsDir, type SrsItem, type StoredCard } from "./types";

const KEY = "bonjour-ban-progress-v1";
const DEVICE_KEY = "bonjour-ban-device";
const scheduler = fsrs({ enable_fuzz: true });

let state: ProgressState = EMPTY_PROGRESS;
let loaded = false;
const listeners = new Set<() => void>();
/** Huy hiệu mới đạt được, để hiện thông báo */
let newBadges: string[] = [];

let deviceId: string | null = null;
/** Mã ngẫu nhiên cho trình duyệt này — dùng để cộng XP giữa nhiều thiết bị mà không đếm trùng */
function device() {
  if (deviceId) return deviceId;
  try {
    deviceId = window.localStorage.getItem(DEVICE_KEY);
    if (!deviceId) {
      deviceId = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
      window.localStorage.setItem(DEVICE_KEY, deviceId);
    }
  } catch {
    deviceId = deviceId ?? "this-device";
  }
  return deviceId;
}

/** Dữ liệu cũ (chưa có deviceXp) → gán toàn bộ XP cho một "thiết bị" */
function migrate(s: ProgressState, owner: string): ProgressState {
  let out = s;
  if (!s.deviceXp || !Object.keys(s.deviceXp).length) {
    const byDay = Object.keys(s.xpByDay ?? {}).length ? s.xpByDay : s.xp ? { [s.streak?.lastDay ?? todayKey()]: s.xp } : {};
    out = { ...out, deviceXp: Object.keys(byDay).length ? { [owner]: { ...byDay } } : {} };
  }
  if (!s.deviceReviews || !Object.keys(s.deviceReviews).length) {
    out = { ...out, deviceReviews: s.reviews ? { [owner]: s.reviews } : {} };
  }
  return out;
}

/** Tính lại các trường tổng (xp, xpByDay, reviews, streak) từ dữ liệu theo thiết bị */
function derive(s: ProgressState): ProgressState {
  const xpByDay: Record<string, number> = {};
  for (const days of Object.values(s.deviceXp)) for (const [d, v] of Object.entries(days)) xpByDay[d] = (xpByDay[d] ?? 0) + v;
  const xp = Object.values(xpByDay).reduce((a, b) => a + b, 0);
  const reviews = Object.values(s.deviceReviews).reduce((a, b) => a + b, 0);

  const days = Object.keys(xpByDay).filter((d) => xpByDay[d] > 0).sort();
  let longest = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && dayDiff(days[i - 1], days[i]) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  const lastDay = days.at(-1) ?? null;
  const current = lastDay && dayDiff(lastDay, todayKey()) <= 1 ? run : 0;
  return { ...s, xp, xpByDay, reviews, streak: { current, longest: Math.max(longest, s.streak.longest), lastDay } };
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY_PROGRESS, ...JSON.parse(raw) };
  } catch {
    /* localStorage bị chặn: chạy chỉ trong bộ nhớ */
  }
  state = derive(migrate(state, device()));
}

function persist() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* bỏ qua */
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function commit(next: ProgressState) {
  const earned = BADGES.filter((b) => !next.badges[b.id] && b.test(next));
  if (earned.length) {
    const now = new Date().toISOString();
    next = { ...next, badges: { ...next.badges, ...Object.fromEntries(earned.map((b) => [b.id, now])) } };
    newBadges = [...newBadges, ...earned.map((b) => b.id)];
  }
  state = { ...next, updatedAt: new Date().toISOString() };
  persist();
  emit();
}

function dayDiff(a: string, b: string) {
  const da = new Date(a + "T00:00:00");
  const db = new Date(b + "T00:00:00");
  return Math.round((db.getTime() - da.getTime()) / 86400000);
}

function withXp(s: ProgressState, amount: number): ProgressState {
  if (amount <= 0) return s;
  const today = todayKey();
  const dev = device();
  const mine = s.deviceXp[dev] ?? {};
  return derive({ ...s, deviceXp: { ...s.deviceXp, [dev]: { ...mine, [today]: (mine[today] ?? 0) + amount } } });
}

/**
 * XP cho một lần làm lại: chỉ thưởng phần điểm cải thiện so với lần tốt nhất,
 * cộng 5 XP luyện tập để giữ chuỗi ngày học — tránh "cày" XP bằng cách làm lại mãi.
 */
function repeatXp(fullXp: number, score: number, prevBest: number) {
  const gain = Math.max(0, score - prevBest);
  return 5 + Math.round((fullXp * gain) / 100);
}

/* ===== Chuyển đổi thẻ FSRS ===== */
function toStored(c: Card): StoredCard {
  return {
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review?.toISOString(),
  };
}
function fromStored(c: StoredCard): Card {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  } as Card;
}

/** Thẻ chiều Việt → Pháp; chưa ôn lần nào thì là thẻ mới */
function revCard(item: SrsItem): Card {
  return item.rev ? fromStored(item.rev) : createEmptyCard(new Date());
}

export function srsId(fr: string) {
  return fr.trim().toLowerCase();
}

/** Giữ sổ lỗi sai gọn: tối đa 200 câu đang chờ, 300 mục tổng cộng (bỏ dấu "đã xong" cũ nhất trước) */
function pruneMistakes(m: Record<string, MistakeEntry>): Record<string, MistakeEntry> {
  const entries = Object.entries(m).sort((a, b) => b[1].at.localeCompare(a[1].at));
  const open = entries.filter(([, v]) => !v.done).slice(0, 200);
  const done = entries.filter(([, v]) => v.done).slice(0, Math.max(0, 300 - open.length));
  return Object.fromEntries([...open, ...done]);
}

/** Các câu còn trong sổ lỗi sai, mới nhất trước */
export function openMistakes(s: ProgressState) {
  return Object.entries(s.mistakes ?? {})
    .filter(([, v]) => !v.done)
    .sort((a, b) => b[1].at.localeCompare(a[1].at))
    .map(([key, v]) => ({ key, ...v }));
}

/* ===== API công khai ===== */
export const progress = {
  get: () => {
    load();
    return state;
  },
  subscribe: (l: () => void) => {
    load();
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  takeNewBadges() {
    const b = newBadges;
    newBadges = [];
    return b;
  },
  addXp(amount: number) {
    load();
    commit(withXp(state, amount));
  },
  /** Ghi nhận hoàn thành bài; trả về số XP thực nhận (lần đầu đủ, làm lại chỉ thưởng phần cải thiện) */
  completeLesson(key: string, score: number, xp: number): number {
    load();
    const prev = state.lessons[key];
    const awarded = prev ? repeatXp(xp, score, prev.best) : xp;
    const next = withXp(state, awarded);
    commit({
      ...next,
      lessons: {
        ...next.lessons,
        [key]: {
          best: Math.max(prev?.best ?? 0, score),
          attempts: (prev?.attempts ?? 0) + 1,
          completedAt: new Date().toISOString(),
        },
      },
    });
    return awarded;
  },
  addCards(items: { fr: string; vi: string; ipa?: string; source?: string }[]) {
    load();
    const srs = { ...state.srs };
    let added = 0;
    for (const it of items) {
      const id = srsId(it.fr);
      if (srs[id]) continue;
      srs[id] = { id, fr: it.fr, vi: it.vi, ipa: it.ipa, source: it.source, card: toStored(createEmptyCard(new Date())) };
      added++;
    }
    if (added) commit({ ...state, srs });
    return added;
  },
  removeCard(id: string) {
    load();
    const srs = { ...state.srs };
    delete srs[id];
    commit({ ...state, srs });
  },
  /** Xem trước khoảng thời gian tiếp theo cho mỗi mức đánh giá */
  previewCard(item: SrsItem, dir: SrsDir = "fr") {
    const rec = scheduler.repeat(dir === "vi" ? revCard(item) : fromStored(item.card), new Date());
    return {
      1: rec[1].card.due,
      2: rec[2].card.due,
      3: rec[3].card.due,
      4: rec[4].card.due,
    } as Record<1 | 2 | 3 | 4, Date>;
  },
  reviewCard(id: string, grade: Grade, dir: SrsDir = "fr") {
    load();
    const item = state.srs[id];
    if (!item) return;
    const { card } = scheduler.next(dir === "vi" ? revCard(item) : fromStored(item.card), new Date(), grade);
    const dev = device();
    const counted = derive({ ...state, deviceReviews: { ...state.deviceReviews, [dev]: (state.deviceReviews[dev] ?? 0) + 1 } });
    // gõ đúng chiều Việt → Pháp khó hơn nên thưởng nhiều hơn
    const next = withXp(counted, grade >= 3 ? (dir === "vi" ? 3 : 2) : 1);
    const updated = dir === "vi" ? { ...item, rev: toStored(card) } : { ...item, card: toStored(card) };
    commit({ ...next, srs: { ...next.srs, [id]: updated } });
  },
  recordExam(slug: string, score: number, total: number) {
    load();
    const prev = state.exams[slug];
    const pct = Math.round((score / Math.max(total, 1)) * 100);
    const full = Math.round(pct / 2) + 10;
    const prevPct = prev ? Math.round((prev.best / Math.max(prev.total, 1)) * 100) : 0;
    const next = withXp(state, prev ? repeatXp(full, pct, prevPct) : full);
    commit({
      ...next,
      exams: { ...next.exams, [slug]: { best: Math.max(prev?.best ?? 0, score), total, at: new Date().toISOString() } },
    });
  },
  recordPronunciation(topic: string, accuracy: number) {
    load();
    // chỉ thưởng 5 XP khi vượt kỷ lục của chủ đề, còn lại 1 XP luyện tập
    const next = withXp(state, accuracy > (state.pronunciation[topic] ?? -1) ? 5 : 1);
    commit({ ...next, pronunciation: { ...next.pronunciation, [topic]: Math.max(next.pronunciation[topic] ?? 0, accuracy) } });
  },
  /**
   * Ghi điểm bài viết / bài nói. Lần đầu nộp: 15 XP; lần sau chỉ 3 XP luyện tập.
   * `source` = "self" (tự chấm theo barème) hoặc "ai".
   */
  recordProduction(id: string, source: "self" | "ai", score: number, total: number) {
    load();
    const prev = state.productions?.[id];
    const next = withXp(state, prev ? 3 : 15);
    const entry: ProductionScore = {
      ...prev,
      total,
      attempts: (prev?.attempts ?? 0) + (source === "self" ? 1 : 0),
      at: new Date().toISOString(),
      [source]: Math.max(prev?.[source] ?? 0, score),
    };
    commit({ ...next, productions: { ...(next.productions ?? {}), [id]: entry } });
  },
  /** Ghi các câu làm sai lần đầu trong một bài luyện tập vào sổ lỗi sai */
  recordMistakes(lessonKey: string, indexes: number[]) {
    load();
    if (!indexes.length) return;
    const now = new Date().toISOString();
    const mistakes = { ...(state.mistakes ?? {}) };
    for (const i of indexes) mistakes[`${lessonKey}#${i}`] = { at: now, wins: 0 };
    commit({ ...state, mistakes: pruneMistakes(mistakes) });
  },
  /** Làm lại một câu trong sổ lỗi sai: đúng 2 lần liên tiếp thì xoá khỏi sổ */
  resolveMistake(key: string, correct: boolean) {
    load();
    const prev = state.mistakes?.[key];
    if (!prev || prev.done) return;
    const wins = correct ? prev.wins + 1 : 0;
    const entry: MistakeEntry = { at: new Date().toISOString(), wins, ...(wins >= 2 ? { done: true } : {}) };
    const next = withXp(state, correct ? 2 : 0);
    commit({ ...next, mistakes: { ...next.mistakes, [key]: entry } });
  },
  /** Kết quả kiểm tra cuối cấp; lần đầu đạt được thưởng 50 XP */
  recordLevelTest(level: string, pct: number, passed: boolean) {
    load();
    const prev = state.levelTests?.[level];
    const xp = passed && !prev?.passed ? 50 : 5;
    const next = withXp(state, xp);
    commit({
      ...next,
      levelTests: {
        ...(next.levelTests ?? {}),
        [level]: { best: Math.max(prev?.best ?? 0, pct), passed: Boolean(prev?.passed || passed), at: new Date().toISOString() },
      },
    });
  },
  setPlacement(level: string, score: number) {
    load();
    // XP kiểm tra đầu vào chỉ nhận một lần
    commit({ ...withXp(state, state.placement ? 0 : 20), placement: { level, score, at: new Date().toISOString() } });
  },
  setDailyGoal(goal: number) {
    load();
    commit({ ...state, dailyGoal: goal });
  },
  /** Thay toàn bộ trạng thái (dùng khi đồng bộ từ máy chủ) */
  replace(next: ProgressState) {
    state = derive(migrate({ ...EMPTY_PROGRESS, ...next }, device()));
    persist();
    emit();
  },
  reset() {
    commit({ ...EMPTY_PROGRESS });
  },
};

/** Gộp tiến độ trên máy với tiến độ trên tài khoản — không bao giờ làm mất dữ liệu. */
export function mergeProgress(a: ProgressState, b: ProgressState): ProgressState {
  const lessons = { ...a.lessons };
  for (const [k, v] of Object.entries(b.lessons)) {
    const x = lessons[k];
    lessons[k] = x
      ? { best: Math.max(x.best, v.best), attempts: Math.max(x.attempts, v.attempts), completedAt: x.completedAt > v.completedAt ? x.completedAt : v.completedAt }
      : v;
  }
  // Dữ liệu từ phiên bản cũ chưa có deviceXp: coi như một thiết bị riêng
  const da = migrate(a, "legacy-local");
  const db = migrate(b, "legacy-remote");
  const deviceXp: Record<string, Record<string, number>> = {};
  for (const src of [da.deviceXp, db.deviceXp])
    for (const [dev, days] of Object.entries(src)) {
      const tgt = (deviceXp[dev] = { ...(deviceXp[dev] ?? {}) });
      for (const [d, v] of Object.entries(days)) tgt[d] = Math.max(tgt[d] ?? 0, v);
    }
  const deviceReviews: Record<string, number> = { ...da.deviceReviews };
  for (const [dev, v] of Object.entries(db.deviceReviews)) deviceReviews[dev] = Math.max(deviceReviews[dev] ?? 0, v);
  const srs = { ...a.srs };
  const later = (p?: StoredCard, q?: StoredCard) => (!p ? q : !q ? p : (q.last_review ?? "") > (p.last_review ?? "") ? q : p);
  for (const [k, v] of Object.entries(b.srs)) {
    const x = srs[k];
    if (!x) {
      srs[k] = v;
      continue;
    }
    // hai chiều được ôn độc lập nên gộp riêng từng chiều
    const base = (v.card.last_review ?? "") > (x.card.last_review ?? "") ? v : x;
    const rev = later(x.rev, v.rev);
    srs[k] = rev ? { ...base, rev } : base;
  }
  const exams = { ...a.exams };
  for (const [k, v] of Object.entries(b.exams)) exams[k] = !exams[k] || v.best > exams[k].best ? v : exams[k];
  const pronunciation = { ...a.pronunciation };
  for (const [k, v] of Object.entries(b.pronunciation)) pronunciation[k] = Math.max(pronunciation[k] ?? 0, v);
  const productions: Record<string, ProductionScore> = { ...(a.productions ?? {}) };
  for (const [k, v] of Object.entries(b.productions ?? {})) {
    const x = productions[k];
    productions[k] = !x
      ? v
      : {
          total: v.total,
          self: x.self === undefined && v.self === undefined ? undefined : Math.max(x.self ?? 0, v.self ?? 0),
          ai: x.ai === undefined && v.ai === undefined ? undefined : Math.max(x.ai ?? 0, v.ai ?? 0),
          attempts: Math.max(x.attempts, v.attempts),
          at: x.at > v.at ? x.at : v.at,
        };
  }
  const mistakes: Record<string, MistakeEntry> = { ...(a.mistakes ?? {}) };
  for (const [k, v] of Object.entries(b.mistakes ?? {})) if (!mistakes[k] || v.at > mistakes[k].at) mistakes[k] = v;
  const levelTests = { ...(a.levelTests ?? {}) };
  for (const [k, v] of Object.entries(b.levelTests ?? {})) {
    const x = levelTests[k];
    levelTests[k] = !x ? v : { best: Math.max(x.best, v.best), passed: x.passed || v.passed, at: x.at > v.at ? x.at : v.at };
  }
  const newer = a.updatedAt > b.updatedAt ? a : b;
  return derive({
    version: 1,
    lessons,
    xp: 0,
    xpByDay: {},
    deviceXp,
    streak: { current: 0, longest: Math.max(a.streak.longest, b.streak.longest), lastDay: null },
    dailyGoal: newer.dailyGoal,
    badges: { ...b.badges, ...a.badges },
    srs,
    reviews: 0,
    deviceReviews,
    exams,
    pronunciation,
    placement: (a.placement?.at ?? "") > (b.placement?.at ?? "") ? a.placement : b.placement ?? a.placement,
    productions,
    mistakes: pruneMistakes(mistakes),
    levelTests,
    updatedAt: newer.updatedAt,
  });
}

const getServerSnapshot = () => EMPTY_PROGRESS;

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, getServerSnapshot);
}

/** Thẻ chiều Pháp → Việt đến hạn ôn */
export function dueCards(s: ProgressState, now = new Date()) {
  return Object.values(s.srs)
    .filter((i) => new Date(i.card.due) <= now)
    .sort((a, b) => a.card.due.localeCompare(b.card.due));
}

/** Đã thuộc chiều Pháp → Việt (FSRS state Review) thì mở chiều Việt → Pháp */
export function reverseUnlocked(i: SrsItem) {
  return i.card.state === 2 || Boolean(i.rev);
}

/** Thẻ chiều Việt → Pháp đến hạn; thẻ chưa ôn chiều này xếp sau thẻ đã có lịch */
export function dueReverse(s: ProgressState, now = new Date()) {
  return Object.values(s.srs)
    .filter((i) => reverseUnlocked(i) && (!i.rev || new Date(i.rev.due) <= now))
    .sort((a, b) => (a.rev?.due ?? "~").localeCompare(b.rev?.due ?? "~"));
}
