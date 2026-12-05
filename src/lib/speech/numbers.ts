/**
 * Đổi số viết bằng chữ số sang chữ tiếng Pháp, để so sánh câu nhận diện giọng nói
 * (máy thường trả "70", "15 €", "10h30") với câu mẫu viết bằng chữ.
 */
const UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
const TENS: Record<number, string> = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };

function below100(n: number): string {
  if (n <= 16) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (t <= 6) {
    if (u === 0) return TENS[t];
    if (u === 1) return `${TENS[t]} et un`;
    return `${TENS[t]}-${UNITS[u]}`;
  }
  if (t === 7) return n === 71 ? "soixante et onze" : `soixante-${below100(n - 60)}`;
  // 80–99
  if (n === 80) return "quatre-vingts";
  return `quatre-vingt-${below100(n - 80)}`;
}

function below1000(n: number): string {
  if (n < 100) return below100(n);
  const h = Math.floor(n / 100);
  const r = n % 100;
  const head = h === 1 ? "cent" : `${UNITS[h]} cent${r === 0 ? "s" : ""}`;
  return r ? `${head} ${below100(r)}` : head;
}

export function numberToFrench(n: number): string {
  if (!Number.isFinite(n) || n < 0 || n > 999_999) return String(n);
  n = Math.floor(n);
  if (n < 1000) return below1000(n);
  const k = Math.floor(n / 1000);
  const r = n % 1000;
  const head = k === 1 ? "mille" : `${below1000(k)} mille`;
  return r ? `${head} ${below1000(r)}` : head;
}

/** Thay chữ số, giờ, ký hiệu tiền tệ/phần trăm bằng chữ tiếng Pháp */
export function expandNumbers(text: string): string {
  return (
    text
      // 1er / 1re → premier / première
      .replace(/\b1(er|re)\b/gi, (_, s: string) => (s.toLowerCase() === "er" ? "premier" : "première"))
      // 10h30, 10 h 30, 10:30
      .replace(/\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?\b/gi, (_, h: string, m?: string) => {
        const hh = Number(h);
        const word = `${numberToFrench(hh)} ${hh <= 1 ? "heure" : "heures"}`;
        return m ? `${word} ${numberToFrench(Number(m))}` : word;
      })
      // 2,50 € → deux euros cinquante
      .replace(/(\d+)[,.](\d{2})\s*€/g, (_, e: string, c: string) => `${numberToFrench(Number(e))} euros ${numberToFrench(Number(c))}`)
      .replace(/€/g, " euros ")
      .replace(/%/g, " pour cent ")
      // gộp dấu cách ngăn hàng nghìn: "1 500" → "1500"
      .replace(/(\d)[\s  ](?=\d{3}\b)/g, "$1")
      .replace(/\d+/g, (d) => ` ${numberToFrench(Number(d))} `)
      .replace(/\s+/g, " ")
      .trim()
  );
}
