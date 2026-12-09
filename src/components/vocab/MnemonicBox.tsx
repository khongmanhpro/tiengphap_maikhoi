"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { Word } from "@/lib/vocab/words";

type Mnemonic = { soundsLike: string; story: string; genderCue: string };

const AI_KEY = "mk-meo-nho-v1";
const OWN_KEY = "mk-meo-rieng-v1";

function readMap<T>(key: string): Record<string, T> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "{}");
  } catch {
    return {};
  }
}
function writeEntry<T>(key: string, id: string, v: T | undefined) {
  const m = readMap<T>(key);
  if (v === undefined) delete m[id];
  else m[id] = v;
  try {
    localStorage.setItem(key, JSON.stringify(m));
  } catch {
    /* hết dung lượng: bỏ qua */
  }
}

let enabledPromise: Promise<boolean> | null = null;
function aiEnabled() {
  enabledPromise ??= fetch("/api/meo-nho")
    .then((r) => r.json())
    .then((d) => Boolean(d.enabled))
    .catch(() => false);
  return enabledPromise;
}

/**
 * Mẹo nhớ theo phương pháp từ khoá: AI gợi ý (nếu máy chủ bật) và ô để tự viết mẹo của mình
 * — mẹo tự nghĩ ra thường nhớ lâu hơn mẹo được cho sẵn.
 */
export function MnemonicBox({ w, open = false }: { w: Word; open?: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [ai, setAi] = useState<Mnemonic | null>(null);
  const [own, setOwn] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [show, setShow] = useState(open);

  useEffect(() => {
    aiEnabled().then(setEnabled);
    setAi(readMap<Mnemonic>(AI_KEY)[w.id] ?? null);
    setOwn(readMap<string>(OWN_KEY)[w.id] ?? "");
    setErr("");
    setShow(open);
  }, [w.id, open]);

  const ask = async () => {
    setLoading(true);
    setErr("");
    try {
      const r = await fetch("/api/meo-nho", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: w.id }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Lỗi");
      setAi(d.result);
      writeEntry(AI_KEY, w.id, d.result);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (!show && !ai && !own)
    return (
      <button type="button" onClick={() => setShow(true)} className="mt-4 text-sm font-semibold text-bleu underline-offset-4 hover:underline">
        💡 Thêm mẹo nhớ cho từ này
      </button>
    );

  return (
    <div className="mt-4 rounded-2xl border-2 border-dashed border-ink/30 bg-paper p-4 text-left">
      <div className="text-xs font-bold uppercase tracking-wide text-ink-soft">💡 Mẹo nhớ</div>
      {ai ? (
        <div className="mt-2 space-y-1.5 text-[15px]">
          <p className="font-semibold">{ai.soundsLike}</p>
          <p>{ai.story}</p>
          {ai.genderCue && <p className="text-ink-soft">{ai.genderCue}</p>}
        </div>
      ) : (
        enabled && (
          <button type="button" onClick={ask} disabled={loading} className="btn btn-ghost btn-sm mt-2">
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} AI gợi ý mẹo nhớ
          </button>
        )
      )}
      {err && <p className="mt-2 text-sm text-rouge">{err}</p>}
      <label className="mt-3 block text-sm font-semibold text-ink-soft" htmlFor={`own-${w.id}`}>
        Mẹo của riêng bạn
      </label>
      <textarea
        id={`own-${w.id}`}
        value={own}
        rows={2}
        maxLength={300}
        onChange={(e) => {
          setOwn(e.target.value);
          writeEntry(OWN_KEY, w.id, e.target.value.trim() ? e.target.value : undefined);
        }}
        placeholder="Từ này nghe giống… / làm mình nhớ tới…"
        className="mt-1 w-full rounded-xl border-2 border-ink/30 bg-card px-3 py-2 text-[15px] outline-none focus:border-ink"
      />
    </div>
  );
}
