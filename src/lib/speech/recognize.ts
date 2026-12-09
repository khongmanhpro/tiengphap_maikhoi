"use client";

import { levenshtein, normalize } from "@/lib/utils";
import { expandNumbers } from "./numbers";

/* Kiểu tối thiểu cho Web Speech API (chưa có trong lib.dom của TS) */
type SRAlternative = { transcript: string; confidence: number };
type SRResultList = ArrayLike<ArrayLike<SRAlternative> & { isFinal: boolean }>;
type SREvent = { results: SRResultList; resultIndex?: number };
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechSupported() {
  return getCtor() !== null;
}

export type ListenHandle = { stop: () => void; result: Promise<string[]> };

/** Nghe một câu tiếng Pháp, trả về các phương án nhận diện (tốt nhất trước). */
export function listenFrench(onInterim?: (t: string) => void): ListenHandle {
  const Ctor = getCtor();
  if (!Ctor) return { stop: () => {}, result: Promise.reject(new Error("unsupported")) };
  const rec = new Ctor();
  rec.lang = "fr-FR";
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = false;

  const result = new Promise<string[]>((resolve, reject) => {
    let finals: string[] = [];
    let interim = "";
    rec.onresult = (e) => {
      const last = e.results[e.results.length - 1];
      if (last.isFinal) {
        finals = Array.from({ length: last.length }, (_, i) => last[i].transcript);
      } else {
        interim = last[0].transcript;
        onInterim?.(interim);
      }
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") resolve(finals.length ? finals : interim ? [interim] : []);
      else reject(new Error(e.error));
    };
    rec.onend = () => resolve(finals.length ? finals : interim ? [interim] : []);
  });
  rec.start();
  return { stop: () => rec.stop(), result };
}

export type TranscriptionHandle = {
  /** Dừng nghe; trả về toàn bộ lời đã nhận diện */
  stop: () => Promise<string>;
};

/**
 * Nghe liên tục một bài nói dài (vài phút). Trình duyệt hay tự ngắt sau một quãng im lặng,
 * nên tự khởi động lại cho tới khi gọi stop().
 */
export function transcribeFrench(onUpdate: (text: string, interim: string) => void, onError?: (e: string) => void): TranscriptionHandle | null {
  const Ctor = getCtor();
  if (!Ctor) return null;
  let done = "";
  let session = "";
  let active = true;
  let finish: ((t: string) => void) | null = null;
  let rec: SpeechRecognitionLike;

  const start = () => {
    rec = new Ctor();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = true;
    session = "";
    rec.onresult = (e) => {
      let finals = "";
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finals += r[0].transcript + " ";
        else interim += r[0].transcript + " ";
      }
      session = finals;
      onUpdate((done + session).trim(), interim.trim());
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
        active = false;
        onError?.(e.error);
      }
    };
    rec.onend = () => {
      done += session;
      session = "";
      if (active) {
        try {
          start();
          return;
        } catch {
          active = false;
        }
      }
      finish?.(done.trim());
    };
    rec.start();
  };
  start();

  return {
    stop: () =>
      new Promise<string>((resolve) => {
        active = false;
        finish = resolve;
        try {
          rec.stop();
        } catch {
          resolve((done + session).trim());
        }
        // phòng khi trình duyệt không gọi onend
        setTimeout(() => resolve((done + session).trim()), 1500);
      }),
  };
}

export type WordScore = { word: string; ok: boolean };

function tokens(s: string) {
  return normalize(expandNumbers(s).replace(/['’]/g, "' "), { keepAccents: false })
    .split(" ")
    .map((w) => w.trim())
    .filter(Boolean);
}

function similar(a: string, b: string) {
  if (a === b) return true;
  const max = Math.max(a.length, b.length);
  return max > 3 && levenshtein(a, b) <= 1;
}

/** So sánh câu mẫu với câu nhận diện được (căn chỉnh LCS, chấp nhận lệch 1 ký tự). */
export function scoreSpeech(target: string, said: string): { words: WordScore[]; accuracy: number } {
  const display = target.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  const t = display.map((w) => tokens(w));
  const s = tokens(said);
  const flatT = t.flat();
  const n = flatT.length;
  const m = s.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = similar(flatT[i], s[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const matched = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (similar(flatT[i], s[j])) {
      matched[i] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  let k = 0;
  const words = display.map((w, idx) => {
    const parts = t[idx];
    const ok = parts.every((_, p) => matched[k + p]);
    k += parts.length;
    return { word: w, ok };
  });
  const accuracy = n ? Math.round((matched.filter(Boolean).length / n) * 100) : 0;
  return { words, accuracy };
}

/** Chọn phương án nhận diện cho điểm cao nhất */
export function bestScore(target: string, alternatives: string[]) {
  let best = { words: scoreSpeech(target, "").words, accuracy: 0, said: "" };
  for (const alt of alternatives) {
    const r = scoreSpeech(target, alt);
    if (r.accuracy >= best.accuracy) best = { ...r, said: alt };
  }
  return best;
}
