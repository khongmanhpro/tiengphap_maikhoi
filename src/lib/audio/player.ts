"use client";

import manifest from "../../../content/audio-manifest.json";
import { audioKey, cleanForSpeech, type Voice } from "./hash";

const MANIFEST = manifest as Record<string, string>;

let current: HTMLAudioElement | null = null;
/** Hàm kết thúc của lần phát đang chạy — gọi khi bị ngắt để nút không kẹt ở trạng thái "đang phát" */
let finishCurrent: (() => void) | null = null;
let frVoices: SpeechSynthesisVoice[] = [];
/** Giọng đã chọn cho từng vai (nữ/nam), xoá khi trình duyệt tải thêm giọng */
let chosen: Partial<Record<Voice, SpeechSynthesisVoice | null>> = {};

function loadVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  chosen = {};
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

/** Giọng "vui" của macOS (Eloquence) và các giọng hiệu ứng — đọc rất máy móc, không dùng để học */
const NOVELTY = /\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bad news|bells|boing|bubbles|cellos|wobble|whisper|zarvox|trinoids|organ|jester|superstar|albert|fred|junior|ralph|kathy)\b/i;

const FEMALE_NAMES = /\b(google|amélie|amelie|audrey|aurélie|aurelie|marie|denise|vivienne|eloise|éloïse|brigitte|coralie|jacqueline|josephine|yvette|celeste|céleste|julie|hortense|sylvie|ariane|charline|léa|lea|virginie|sabine|chantal|caroline|elsa|hélène|helene)\b/i;
const MALE_NAMES = /\b(thomas|jacques|henri|rémy|remy|alain|claude|jérôme|jerome|maurice|yves|paul|antoine|jean|fabrice|gérard|gerard|guillaume|nicolas|mathieu|daniel|sébastien|sebastien|lucien|xavier)\b/i;

function voiceGender(v: SpeechSynthesisVoice): Voice | undefined {
  // Google français là giọng nữ; kiểm tra nữ trước vì tên "Google" không chứa tên người
  if (FEMALE_NAMES.test(v.name)) return "f";
  if (MALE_NAMES.test(v.name)) return "m";
  return undefined;
}

/** Điểm chất lượng: giọng neural/online > Google > Premium/Enhanced > giọng thường; ưu tiên giọng Pháp chuẩn fr-FR */
function voiceScore(v: SpeechSynthesisVoice) {
  let s = 0;
  if (/natural|neural|online/i.test(v.name)) s += 100;
  if (/google/i.test(v.name)) s += 80;
  if (/premium/i.test(v.name)) s += 70;
  if (/enhanced|amélioré/i.test(v.name)) s += 60;
  // giọng mặc định quen thuộc, đọc rõ hơn các giọng cùng loại
  if (/thomas|audrey|aurélie|aurelie/i.test(v.name)) s += 2;
  if (v.lang.toLowerCase().replace("_", "-") === "fr-fr") s += 20;
  else s += 5;
  return s;
}

/** Chọn giọng hay nhất đúng giới tính; không có thì lấy giọng hay nhất bất kỳ (bỏ giọng hiệu ứng) */
function pickVoice(voice: Voice): SpeechSynthesisVoice | undefined {
  if (!frVoices.length) loadVoices();
  if (chosen[voice] !== undefined) return chosen[voice] ?? undefined;
  const usable = frVoices.filter((v) => !NOVELTY.test(v.name));
  const pool = usable.length ? usable : frVoices;
  const byScore = [...pool].sort((a, b) => voiceScore(b) - voiceScore(a));
  const best = byScore.find((v) => voiceGender(v) === voice) ?? byScore[0];
  // chỉ ghi nhớ khi danh sách giọng đã tải xong
  if (frVoices.length) chosen[voice] = best ?? null;
  return best;
}

/**
 * Chia văn bản dài thành các đoạn ngắn theo dòng/câu (≤ ~180 ký tự).
 * Chrome tự ngắt giọng đọc online sau khoảng 15 giây, nên đọc từng đoạn nối tiếp nhau.
 */
export function speechChunks(text: string, max = 180): string[] {
  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/^\s*[—–-]\s*/, "").trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const line of lines) {
    const sentences = line.match(/[^.!?…]+(?:[.!?…]+["»”)]*|$)/g)?.map((x) => x.trim()).filter(Boolean) ?? [line];
    let cur = "";
    for (const sen of sentences) {
      if (cur && (cur + " " + sen).length > max) {
        out.push(cur);
        cur = sen;
      } else cur = cur ? `${cur} ${sen}` : sen;
    }
    if (cur) out.push(cur);
  }
  return out.length ? out : [text];
}

function speakWithBrowser(text: string, voice: Voice, rate: number, resolve: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return resolve();
  const v = pickVoice(voice);
  const parts = speechChunks(text);
  let finished = false;
  const done = () => {
    if (!finished) {
      finished = true;
      resolve();
    }
  };
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(cleanForSpeech(part));
    u.lang = "fr-FR";
    // giọng máy đọc quá chậm nghe méo, nên chế độ chậm không xuống dưới 0.75
    u.rate = rate < 1 ? 0.75 : 0.95;
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    if (i === parts.length - 1) u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  });
}
