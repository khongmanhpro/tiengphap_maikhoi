import { getVocabBank } from "@/lib/vocab/bank";

export const dynamic = "force-static";

/** Ngân hàng từ (tĩnh, sinh lúc build) — phiên học từ vựng tải về khi cần */
export function GET() {
  return Response.json(getVocabBank());
}
