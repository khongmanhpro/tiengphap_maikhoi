"use client";

import manifest from "../../../content/audio-manifest.json";
import { audioKey, cleanForSpeech, type Voice } from "./hash";

const MANIFEST = manifest as Record<string, string>;

let current: HTMLAudioElement | null = null;
/** Hàm kết thúc của lần phát đang chạy — gọi khi bị ngắt để nút không kẹt ở trạng thái "đang phát" */
let finishCurrent: (() => void) | null = null;
let frVoices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  frVoices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("fr"));
}
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

export function hasRecordedAudio(text: string, voice: Voice = "f") {
  return Boolean(MANIFEST[audioKey(text, voice)]);
}

export function stopAudio() {
  const finish = finishCurrent;
  finishCurrent = null;
  current?.pause();
  current = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  finish?.();
}

/** Tạo promise chỉ resolve một lần, dù kết thúc tự nhiên hay bị stopAudio() ngắt */
function track(run: (done: () => void) => void): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      if (finishCurrent === done) finishCurrent = null;
      resolve();
    };
    finishCurrent = done;
    run(done);
  });
}

/**
 * Phát câu tiếng Pháp: ưu tiên file mp3 tạo sẵn bằng ElevenLabs,
 * nếu chưa có thì dùng giọng đọc tiếng Pháp của trình duyệt.
 */
export function playFrench(text: string, opts: { voice?: Voice; slow?: boolean } = {}): Promise<void> {
  const voice = opts.voice ?? "f";
  const rate = opts.slow ? 0.7 : 1;
  stopAudio();
  const url = MANIFEST[audioKey(text, voice)] ?? MANIFEST[audioKey(text, voice === "f" ? "m" : "f")];

  if (url) {
    return track((done) => {
      const a = new Audio(url);
      a.playbackRate = rate;
      // giữ cao độ tự nhiên khi đọc chậm
      (a as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
      current = a;
      const fallback = () => {
        if (current !== a) return done();
        current = null;
        speakWithBrowser(text, voice, rate, done);
      };
      a.onended = done;
      a.onerror = fallback;
      a.play().catch(fallback);
    });
  }
  return track((done) => speakWithBrowser(text, voice, rate, done));
}

function speakWithBrowser(text: string, voice: Voice, rate: number, resolve: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return resolve();
  if (!frVoices.length) loadVoices();
  const u = new SpeechSynthesisUtterance(cleanForSpeech(text));
  u.lang = "fr-FR";
  u.rate = rate * 0.95;
  const preferred =
    frVoices.find((v) => v.lang === "fr-FR" && /google|premium|enhanced|amélie|thomas|audrey|marie/i.test(v.name)) ??
    frVoices.find((v) => v.lang === "fr-FR") ??
    frVoices[0];
  if (preferred) u.voice = preferred;
  if (voice === "m") u.pitch = 0.85;
  u.onend = () => resolve();
  u.onerror = () => resolve();
  window.speechSynthesis.speak(u);
}
