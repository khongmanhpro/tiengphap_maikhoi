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

/** Chữ chỉ có trong tiếng Việt (tiếng Pháp không dùng) */
const VIET_ONLY = /[ăđơưáíóúýãĩõũỹảẻỉỏủỷạẹịọụỵấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữựìòỳ]/i;

function isNote(inner: string) {
  return /\d/.test(inner) || /^[mf]$/i.test(inner.trim()) || VIET_ONLY.test(inner);
}

type SpeakTable = { rows: string[][]; say?: Record<string, string>; subject?: number };

/** Chủ ngữ để đọc: bỏ phần chú thích trong ngoặc, lấy lựa chọn đầu ("il / elle / on" → "il") */
function subjectOf(cell: string) {
  return cell.replace(/\([^)]*\)/g, "").split("/")[0].trim();
}

/**
 * Câu cần đọc cho ô (ri, ci) của bảng có nút loa:
 * - ưu tiên câu trong "say";
 * - ô chỉ có một từ thì ghép chủ ngữ ("je" + "irais" → "j'irais");
 * - bỏ **in đậm**, dấu giống/số "(e)", "(s)" và đọc "/" thành dấu phẩy.
 */
export function tableCellSpeech(table: SpeakTable, ri: number, ci: number) {
  const cell = table.rows[ri]?.[ci] ?? "";
  if (table.say?.[cell]) return cleanForSpeech(table.say[cell]);
  let t = cell
    .replace(/\*\*/g, "")
    .replace(/\((?:e|s|es|le|ne)\)/g, "")
    // bỏ chú thích không phải tiếng Pháp trong ngoặc: "(đầu)", "(1)", "(m)", "(f)"
    .replace(/\s*\(([^)]*)\)/g, (m, inner: string) => (isNote(inner) ? "" : m))
    .trim();
  if (!/\p{L}/u.test(t)) return "";
  if (table.subject !== undefined && ci !== table.subject && !/\s/.test(t)) {
    const subj = subjectOf(table.rows[ri]?.[table.subject] ?? "");
    if (subj) t = /(^|\s)je$/i.test(subj) && /^[aeiouyéèêâîôûh]/i.test(t) ? `${subj.slice(0, -1)}'${t}` : `${subj} ${t}`;
  }
  t = t.replace(/([.!?,;:])\s*\/\s*/g, "$1 ").replace(/\s*\/\s*/g, ", ");
  return cleanForSpeech(t);
}

/**
 * Tách nội dung chip {{hiển thị|câu đọc}} theo dấu "|" CUỐI CÙNG,
 * để phần hiển thị vẫn được chứa "|" (vd. "un garçon et | une fille").
 */
export function splitChip(inner: string): { shown: string; speech?: string } {
  const k = inner.lastIndexOf("|");
  if (k < 0) return { shown: inner };
  return { shown: inner.slice(0, k).trim(), speech: inner.slice(k + 1).trim() };
}

/** Các câu cần đọc trong cú pháp {{hiển thị}} / {{hiển thị|câu đọc}} của văn bản bài học */
export function inlineSpeech(text: string | undefined): string[] {
  if (!text) return [];
  return [...text.matchAll(/\{\{([^}]+)\}\}/g)].map((m) => {
    const { shown, speech } = splitChip(m[1]);
    return cleanForSpeech(speech ?? shown);
  });
}

/** Bỏ định dạng **in đậm** và {{…}} để hiện văn bản thường (mô tả SEO, đoạn tóm tắt) */
export function plainText(text: string) {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\{\{([^}]+)\}\}/g, (_, c: string) => `« ${splitChip(c).shown} »`);
}
