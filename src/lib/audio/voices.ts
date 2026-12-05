import type { Voice } from "./hash";

/**
 * Ranh giới từ hỗ trợ Unicode: `\b` của JS coi chữ có dấu (é, à…) là ký tự
 * không thuộc từ, nên "Chloé" hay "employée" sẽ không khớp. Dùng lookaround \p{L} thay thế.
 */
function words(list: string[]) {
  return new RegExp(`(?<!\\p{L})(?:${list.join("|")})(?!\\p{L})`, "iu");
}

const FEMALE_PREFIX = /^(mme|madame|mlle|mademoiselle|la|une)(?!\p{L})/iu;
const MALE_PREFIX = /^(m\.|monsieur|le|un)(?!\p{L})/iu;

const FEMALE = words([
  // tên Việt
  "linh", "lan", "mai", "hoa", "hương", "huong", "thu", "ngọc", "ngoc", "trang", "vy", "my", "hà", "nga", "thảo", "thao", "hằng", "yến", "chi",
  // tên Pháp
  "marie", "sophie", "claire", "julie", "camille", "léa", "lea", "emma", "chloé", "chloe", "anne", "alice", "inès", "ines", "manon", "sarah", "laura", "lucie", "élise", "elise", "amélie", "amelie",
  // danh xưng / nghề giống cái
  "cliente", "vendeuse", "serveuse", "professeure", "étudiante", "agente", "employée", "infirmière", "pharmacienne", "directrice", "femme", "mère", "maman", "sœur", "soeur", "grand-mère", "tante",
]);

const MALE = words([
  "lucas", "paul", "pierre", "thomas", "hugo", "louis", "jean", "marc", "nicolas", "antoine", "julien",
  "minh", "nam", "hùng", "hung", "tuấn", "tuan", "long", "đức", "duc", "bảo", "bao", "khoa", "quang", "huy", "hải", "hai", "phong", "sơn", "son",
  "serveur", "vendeur", "client", "professeur", "étudiant", "agent", "employé", "médecin", "docteur", "pharmacien", "directeur", "homme", "père", "papa", "frère", "frere", "grand-père", "oncle",
]);

/** Đoán giọng từ tên hoặc danh xưng; undefined nếu không đoán được */
export function guessVoice(speaker: string): Voice | undefined {
  const s = speaker.trim().replace(/^l['’]/i, "");
  if (FEMALE_PREFIX.test(speaker.trim())) return "f";
  if (MALE_PREFIX.test(speaker.trim())) return "m";
  if (FEMALE.test(s)) return "f";
  if (MALE.test(s)) return "m";
  return undefined;
}

/**
 * Chọn giọng đọc cho người nói trong hội thoại.
 * Đoán theo tên/danh xưng; người không đoán được nhận giọng khác với người còn lại.
 */
export function voiceMap(speakers: string[]): Record<string, Voice> {
  const unique = [...new Set(speakers)];
  const map: Record<string, Voice> = {};
  for (const s of unique) {
    const g = guessVoice(s);
    if (g) map[s] = g;
  }
  unique.forEach((s, i) => {
    if (map[s]) return;
    const others = Object.values(map);
    // ưu tiên giọng ít được dùng hơn để hai người nói nghe khác nhau
    const f = others.filter((v) => v === "f").length;
    const m = others.filter((v) => v === "m").length;
    map[s] = f === m ? (i % 2 === 0 ? "f" : "m") : f < m ? "f" : "m";
  });
  return map;
}
