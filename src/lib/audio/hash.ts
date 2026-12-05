/**
 * Khoá audio dùng chung giữa script tạo audio (Node) và trình duyệt.
 * voice: "f" (giọng nữ, mặc định) hoặc "m" (giọng nam).
 */
export type Voice = "f" | "m";

export function cleanForSpeech(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export function audioKey(text: string, voice: Voice = "f") {
  const s = `${voice}|${cleanForSpeech(text)}`;
  // FNV-1a 32-bit, hai lượt để giảm va chạm → 16 ký tự hex
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x5bd1e995);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}
