import { ogImage, OG_SIZE } from "@/lib/og";

export const alt = "Mạnh Khôi — Học tiếng Pháp miễn phí từ A1 đến B2";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ eyebrow: "Miễn phí · A1 → B2", title: "Từ « Bonjour » đến giảng đường nước Pháp", subtitle: "Lộ trình, luyện thi TCF/DELF và cẩm nang du học cho người Việt" });
}
