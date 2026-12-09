/**
 * Tạo sẵn file mp3 cho mọi câu tiếng Pháp trong content/ bằng ElevenLabs.
 *
 *   npm run audio -- --dry-run     # chỉ đếm số câu & số ký tự (ước tính chi phí)
 *   npm run audio                  # tạo các file còn thiếu
 *   npm run audio -- --limit 20    # tạo thử 20 file
 *
 * Cần trong .env.local:
 *   ELEVENLABS_API_KEY=...
 *   ELEVENLABS_VOICE_FEMALE=<voice id giọng nữ tiếng Pháp>
 *   ELEVENLABS_VOICE_MALE=<voice id giọng nam tiếng Pháp>
 *   ELEVENLABS_MODEL=eleven_multilingual_v2   (tuỳ chọn)
 *   AUDIO_BASE_URL=/audio                      (tuỳ chọn, ví dụ URL CDN)
 *
 * File được đặt tên theo mã băm của (giọng + câu), nên câu đã có audio sẽ không bị tạo lại.
 */
import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import { audioKey, cleanForSpeech, inlineSpeech, tableCellSpeech, type Voice } from "../src/lib/audio/hash";
import { voiceMap } from "../src/lib/audio/voices";

config({ path: ".env.local" });
config();

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content");
const OUT_DIR = path.join(ROOT, "public", "audio");
const MANIFEST = path.join(CONTENT, "audio-manifest.json");
const BASE_URL = (process.env.AUDIO_BASE_URL ?? "/audio").replace(/\/$/, "");

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const LIMIT = args.includes("--limit") ? Number(args[args.indexOf("--limit") + 1]) : Infinity;

type Item = { text: string; voice: Voice };
const items = new Map<string, Item>();
function add(text: string | undefined, voice: Voice = "f") {
  if (!text) return;
  const t = cleanForSpeech(text);
  if (!t) return;
  items.set(audioKey(t, voice), { text: t, voice });
}

const readJson = (f: string) => JSON.parse(fs.readFileSync(f, "utf8"));

/* ===== Thu thập câu ===== */
for (const level of fs.readdirSync(path.join(CONTENT, "levels"))) {
  const dir = path.join(CONTENT, "levels", level, "lessons");
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const l = readJson(path.join(dir, f));
    for (const v of l.vocab ?? []) {
      add(v.fr);
      add(v.example?.fr);
    }
    for (const s of l.sections ?? []) {
      if (s.type === "grammar") {
        for (const e of s.examples ?? []) add(e.fr);
        for (const x of [...s.body, s.tip]) for (const t of inlineSpeech(x)) add(t);
        const t = s.table;
        if (t?.speak)
          t.rows.forEach((row: string[], ri: number) => {
            for (const ci of t.speak) add(tableCellSpeech(t, ri, ci));
          });
      }
      if (s.type === "listening") add(s.script);
      if (s.type === "dialogue") {
        const vm = voiceMap(s.lines.map((x: { speaker: string }) => x.speaker));
        for (const line of s.lines) add(line.fr, vm[line.speaker]);
      }
    }
    for (const ex of l.exercises ?? []) {
      if (ex.type === "mcq") add(ex.audio);
      if (ex.type === "fill") add(ex.sentence.replace("___", ex.answers[0]));
      if (ex.type === "dictation" || ex.type === "reorder" || ex.type === "speak") add(ex.fr);
      if (ex.type === "match") for (const p of ex.pairs) add(p.fr);
    }
  }
}

const placementFile = path.join(CONTENT, "placement.json");
if (fs.existsSync(placementFile)) for (const q of readJson(placementFile).questions) add(q.audio);

const pronFile = path.join(CONTENT, "pronunciation.json");
if (fs.existsSync(pronFile)) {
  for (const t of readJson(pronFile).topics) {
    for (const x of [...t.explain, t.tip]) for (const w of inlineSpeech(x)) add(w);
    for (const p of t.pairs ?? []) {
      add(p.a.fr);
      add(p.b.fr);
    }
    for (const p of t.practice) add(p.fr);
  }
}

const examDir = path.join(CONTENT, "exams");
for (const f of fs.readdirSync(examDir).filter((x) => x.endsWith(".json"))) {
  for (const part of readJson(path.join(examDir, f)).parts) {
    if (part.kind === "listening") for (const it of part.items) add(it.stimulus);
  }
}

/* ===== Tạo audio ===== */
const manifest: Record<string, string> = fs.existsSync(MANIFEST) ? readJson(MANIFEST) : {};
const missing = [...items.entries()].filter(([key]) => !fs.existsSync(path.join(OUT_DIR, `${key}.mp3`)));
const chars = missing.reduce((n, [, it]) => n + it.text.length, 0);

console.log(`Tổng: ${items.size} câu · đã có: ${items.size - missing.length} · cần tạo: ${missing.length} (${chars.toLocaleString("vi-VN")} ký tự)`);

// Đồng bộ manifest với các file đã có trên đĩa
for (const [key] of items) if (fs.existsSync(path.join(OUT_DIR, `${key}.mp3`))) manifest[key] = `${BASE_URL}/${key}.mp3`;

if (DRY) {
  writeManifest();
  process.exit(0);
}

const API_KEY = process.env.ELEVENLABS_API_KEY;
const VOICES: Record<Voice, string | undefined> = {
  f: process.env.ELEVENLABS_VOICE_FEMALE,
  m: process.env.ELEVENLABS_VOICE_MALE ?? process.env.ELEVENLABS_VOICE_FEMALE,
};
const MODEL = process.env.ELEVENLABS_MODEL ?? "eleven_multilingual_v2";

if (!API_KEY || !VOICES.f) {
  console.error("Thiếu ELEVENLABS_API_KEY hoặc ELEVENLABS_VOICE_FEMALE trong .env.local");
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

async function tts(item: Item): Promise<Buffer> {
  const body: Record<string, unknown> = {
    text: item.text,
    model_id: MODEL,
    voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true },
  };
  if (/turbo_v2_5|flash|v3/.test(MODEL)) body.language_code = "fr";
  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[item.voice]}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": API_KEY!, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify(body),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }
    throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  }
  throw new Error("ElevenLabs: thử lại quá nhiều lần");
}

let done = 0;
let failed = 0;
const queue = missing.slice(0, LIMIT);
async function worker() {
  while (queue.length) {
    const [key, item] = queue.shift()!;
    try {
      const buf = await tts(item);
      fs.writeFileSync(path.join(OUT_DIR, `${key}.mp3`), buf);
      manifest[key] = `${BASE_URL}/${key}.mp3`;
      done++;
      if (done % 10 === 0) writeManifest();
      process.stdout.write(`\r✓ ${done}/${Math.min(missing.length, LIMIT)}  `);
    } catch (e) {
      failed++;
      console.error(`\n✗ "${item.text}": ${(e as Error).message}`);
      if (/401|quota|credits/i.test((e as Error).message)) queue.length = 0;
    }
  }
}

Promise.all([worker(), worker(), worker()]).then(() => {
  writeManifest();
  console.log(`\nXong: tạo ${done} file, lỗi ${failed}.`);
});

function writeManifest() {
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(MANIFEST, JSON.stringify(sorted, null, 0) + "\n");
}
