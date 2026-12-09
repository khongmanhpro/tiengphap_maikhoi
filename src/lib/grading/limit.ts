import "server-only";

/**
 * Giới hạn số lượt AI chấm trong bộ nhớ (một tiến trình Node — đủ cho một VPS).
 * - Mỗi IP: AI_GRADE_DAILY_LIMIT lượt/ngày (mặc định 10)
 * - Toàn site: AI_GRADE_GLOBAL_LIMIT lượt/ngày (mặc định 100) — chặn chi phí API tăng đột biến
 */
const perIp = new Map<string, number>();
let global = 0;
let day = "";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function num(v: string | undefined, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function limits() {
  return {
    perIp: num(process.env.AI_GRADE_DAILY_LIMIT, 10),
    global: num(process.env.AI_GRADE_GLOBAL_LIMIT, 100),
  };
}

function roll() {
  const d = today();
  if (d !== day) {
    day = d;
    global = 0;
    perIp.clear();
  }
}

/** Giữ chỗ một lượt; trả về lý do nếu hết lượt */
export function takeSlot(ip: string): { ok: true; remaining: number } | { ok: false; reason: "ip" | "global" } {
  roll();
  const l = limits();
  if (global >= l.global) return { ok: false, reason: "global" };
  const used = perIp.get(ip) ?? 0;
  if (used >= l.perIp) return { ok: false, reason: "ip" };
  perIp.set(ip, used + 1);
  global++;
  return { ok: true, remaining: l.perIp - used - 1 };
}

/** Trả lại lượt khi lần chấm thất bại vì lỗi phía máy chủ */
export function releaseSlot(ip: string) {
  roll();
  const used = perIp.get(ip) ?? 0;
  if (used > 0) perIp.set(ip, used - 1);
  if (global > 0) global--;
}

export function remainingFor(ip: string) {
  roll();
  const l = limits();
  return Math.max(0, Math.min(l.perIp - (perIp.get(ip) ?? 0), l.global - global));
}
