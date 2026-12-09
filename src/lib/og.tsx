import { ImageResponse } from "next/og";
import { fold } from "@/lib/utils";

export const OG_SIZE = { width: 1200, height: 630 };

const C = { paper: "#fff8ec", ink: "#1b1f3b", soft: "#545a7c", bleu: "#2f5bea", rouge: "#f0503c", beurre: "#ffc94a", menthe: "#19b37d" };
const ACCENT: Record<string, string> = { a1: C.menthe, a2: C.bleu, b1: C.beurre, b2: C.rouge, tcf: C.bleu, delf: C.rouge, guide: C.menthe };

/** Tải font Baloo 2 chỉ với các ký tự cần vẽ (Google Fonts, lúc build). Lỗi mạng → trả về null. */
async function loadFont(text: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Baloo+2:wght@${weight}&text=${encodeURIComponent(text)}`, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; og-image)" },
      })
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Ảnh chia sẻ mạng xã hội theo phong cách "sticker" của site */
export async function ogImage({ eyebrow, title, subtitle, accent = "a1" }: { eyebrow: string; title: string; subtitle?: string; accent?: string }) {
  const all = `${eyebrow}${title}${subtitle ?? ""}Mạnh Khôi · Học tiếng Pháp miễn phí MK`;
  const [bold, medium] = await Promise.all([loadFont(all, 800), loadFont(all, 500)]);
  // không có font tiếng Việt thì bỏ dấu, tránh hiện ô vuông
  const t = (s: string) => (bold ? s : fold(s).replace(/(^|\s)\S/g, (m) => m.toUpperCase()));
  const color = ACCENT[accent] ?? C.bleu;
  const fonts = [bold && { name: "Baloo", data: bold, weight: 800 as const }, medium && { name: "Baloo", data: medium, weight: 500 as const }].filter(
    (f): f is { name: string; data: ArrayBuffer; weight: 800 | 500 } => Boolean(f),
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.paper, padding: 48, fontFamily: "Baloo" }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            border: `6px solid ${C.ink}`,
            borderRadius: 40,
            background: "#ffffff",
            boxShadow: `0 14px 0 0 ${C.ink}`,
            padding: "48px 56px",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ position: "absolute", right: -80, top: -80, width: 260, height: 260, borderRadius: 999, background: color, border: `6px solid ${C.ink}` }} />
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: C.ink, background: color === C.beurre ? C.beurre : `${color}22`, border: `4px solid ${C.ink}`, borderRadius: 999, padding: "4px 22px" }}>
              {t(eyebrow)}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: title.length > 40 ? 64 : 80, fontWeight: 800, color: C.ink, lineHeight: 1.08, maxWidth: 960 }}>{t(title)}</div>
            {subtitle && <div style={{ marginTop: 18, fontSize: 34, fontWeight: 500, color: C.soft, maxWidth: 980 }}>{t(subtitle)}</div>}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex", width: 64, height: 64, borderRadius: 18, border: `4px solid ${C.ink}`, overflow: "hidden" }}>
              <div style={{ flex: 1, background: C.bleu }} />
              <div style={{ flex: 1, background: "#fff" }} />
              <div style={{ flex: 1, background: C.rouge }} />
            </div>
            <div style={{ fontSize: 34, fontWeight: 800, color: C.ink }}>{t("Mạnh Khôi · Học tiếng Pháp miễn phí")}</div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: fonts.length ? fonts : undefined },
  );
}
