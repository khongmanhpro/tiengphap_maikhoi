import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { clientIp, getAnthropic } from "@/lib/ai/client";
import { createLimiter } from "@/lib/grading/limit";
import { getVocabBank } from "@/lib/vocab/bank";
import { displayFr } from "@/lib/vocab/words";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Mẹo nhớ từ theo phương pháp từ khoá (keyword method — Atkinson & Raugh 1975):
 * tìm một từ tiếng Việt nghe giống từ tiếng Pháp, rồi tạo một hình ảnh nối từ khoá đó với nghĩa.
 * Với danh từ, thêm hình ảnh gắn với giống (Desrochers và cộng sự, 1989).
 */
const MODEL = process.env.AI_MNEMONIC_MODEL || process.env.AI_GRADE_MODEL || "claude-haiku-5-5";
const FALLBACK = /haiku/.test(MODEL) ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };
const limiter = createLimiter({ ipEnv: "AI_MNEMONIC_DAILY_LIMIT", globalEnv: "AI_MNEMONIC_GLOBAL_LIMIT", ipDefault: 40, globalDefault: 1500 });
/** Mẹo của một từ không phụ thuộc người học → giữ lại, lần sau trả ngay không tốn lượt */
const cache = new Map<string, Mnemonic>();
const NO_STORE = { "Cache-Control": "no-store" };

const Output = z.object({
  soundsLike: z.string(),
  story: z.string(),
  genderCue: z.string(),
});
export type Mnemonic = z.infer<typeof Output>;

const SYSTEM = `You create vocabulary mnemonics for Vietnamese learners of French, using the keyword method.
Write everything in natural Vietnamese (French words stay in French).

1. soundsLike: one to three common Vietnamese words or syllables that SOUND like the French word when spoken (use the IPA; ignore spelling). Show it as: « French » nghe như "…". If no Vietnamese sound-alike is reasonably close, give the closest English or well-known loanword instead and say so.
2. story: one or two short, vivid, concrete sentences (max 40 words) that link the sound-alike to the MEANING, so that hearing the French word brings the image back. Make it visual and a little funny; keep it suitable for teenagers. Do not explain the method.
3. genderCue: only for nouns with a known gender — one short sentence that puts a male figure (ông chú, anh chàng…) in the image for masculine or a female figure (bà cô, cô gái…) for feminine, so the learner remembers le/la. Otherwise return an empty string.
Be accurate about the meaning given. Never invent a different meaning.`;

export async function GET(req: NextRequest) {
  const enabled = getAnthropic() !== null;
  return NextResponse.json({ enabled, remaining: enabled ? limiter.remaining(clientIp(req)) : 0 }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const anthropic = getAnthropic();
  if (!anthropic) return NextResponse.json({ error: "Máy chủ chưa bật AI." }, { status: 503, headers: NO_STORE });
  const body = z.object({ id: z.string().max(200) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400, headers: NO_STORE });
  // chỉ nhận từ có trong ngân hàng từ của site — không cho dùng API như một chatbot tự do
  const w = getVocabBank().words[body.data.id];
  if (!w) return NextResponse.json({ error: "Không tìm thấy từ này." }, { status: 404, headers: NO_STORE });

  const hit = cache.get(w.id);
  if (hit) return NextResponse.json({ result: hit }, { headers: NO_STORE });

  const ip = clientIp(req);
  const slot = limiter.take(ip);
  if (!slot.ok)
    return NextResponse.json(
      { error: slot.reason === "ip" ? "Hôm nay bạn đã dùng hết lượt mẹo nhớ AI — thử tự nghĩ một mẹo nhé!" : "Hôm nay hệ thống đã hết lượt mẹo nhớ AI." },
      { status: 429, headers: NO_STORE },
    );

  const gender = w.pos === "n" && w.gender ? (w.gender === "m" ? "masculine" : "feminine") : "not a noun / no gender";
  try {
    const msg = await anthropic.beta.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      ...FALLBACK,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `French: ${displayFr(w)}\nIPA: ${w.ipa ?? "(not given)"}\nPart of speech: ${w.pos ?? "?"}\nGender: ${gender}\nVietnamese meaning: ${w.vi}${w.ex ? `\nExample: ${w.ex.fr} — ${w.ex.vi}` : ""}`,
        },
      ],
      output_config: { effort: "low", format: betaZodOutputFormat(Output) },
    });
    const out = msg.parsed_output;
    if (msg.stop_reason === "refusal" || !out) {
      limiter.release(ip);
      return NextResponse.json({ error: "AI chưa nghĩ ra mẹo cho từ này." }, { status: 502, headers: NO_STORE });
    }
    const result: Mnemonic = { ...out, genderCue: gender.startsWith("not") ? "" : out.genderCue };
    cache.set(w.id, result);
    return NextResponse.json({ result }, { headers: NO_STORE });
  } catch (e) {
    limiter.release(ip);
    if (e instanceof Anthropic.APIError) console.error(`[meo-nho] API error ${e.status}: ${e.message}`);
    return NextResponse.json({ error: "AI tạm thời không phản hồi, thử lại sau nhé." }, { status: 502, headers: NO_STORE });
  }
}
