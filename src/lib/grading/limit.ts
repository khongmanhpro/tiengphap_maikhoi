import "server-only";

/**
 * Giới hạn số lượt gọi AI trong bộ nhớ (một tiến trình Node — đủ cho một VPS).
 * Mỗi tính năng có một bộ đếm riêng: theo IP mỗi ngày và cho toàn site mỗi ngày (chặn chi phí tăng đột biến).
 */
function today() {
  return new Date().toISOString().slice(0, 10);
}

function num(v: string | undefined, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function createLimiter(opts: { ipEnv: string; globalEnv: string; ipDefault: number; globalDefault: number }) {
  const perIp = new Map<string, number>();
  let global = 0;
  let day = "";
  const limits = () => ({
    perIp: num(process.env[opts.ipEnv], opts.ipDefault),
    global: num(process.env[opts.globalEnv], opts.globalDefault),
  });
  const roll = () => {
    const d = today();
    if (d !== day) {
      day = d;
      global = 0;
      perIp.clear();
    }
  };
  return {
    limits,
    /** Giữ chỗ một lượt; trả về lý do nếu hết lượt */
    take(ip: string): { ok: true; remaining: number } | { ok: false; reason: "ip" | "global" } {
      roll();
      const l = limits();
      if (global >= l.global) return { ok: false, reason: "global" };
      const used = perIp.get(ip) ?? 0;
      if (used >= l.perIp) return { ok: false, reason: "ip" };
      perIp.set(ip, used + 1);
      global++;
      return { ok: true, remaining: l.perIp - used - 1 };
    },
    /** Trả lại lượt khi lần gọi thất bại vì lỗi phía máy chủ */
    release(ip: string) {
      roll();
      const used = perIp.get(ip) ?? 0;
      if (used > 0) perIp.set(ip, used - 1);
      if (global > 0) global--;
    },
    remaining(ip: string) {
      roll();
      const l = limits();
      return Math.max(0, Math.min(l.perIp - (perIp.get(ip) ?? 0), l.global - global));
    },
  };
}

/** AI chấm bài viết/nói: AI_GRADE_DAILY_LIMIT lượt/IP/ngày (10), AI_GRADE_GLOBAL_LIMIT lượt/ngày (100) */
const grading = createLimiter({ ipEnv: "AI_GRADE_DAILY_LIMIT", globalEnv: "AI_GRADE_GLOBAL_LIMIT", ipDefault: 10, globalDefault: 100 });
export const limits = grading.limits;
export const takeSlot = grading.take;
export const releaseSlot = grading.release;
export const remainingFor = grading.remaining;
