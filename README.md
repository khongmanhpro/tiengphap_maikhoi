# Mạnh Khôi — Học tiếng Pháp từ con số 0 đến B2

Website học tiếng Pháp **miễn phí** cho người Việt muốn du học Pháp: lộ trình A1 → B2, bài học có audio, 6 dạng bài tập, flashcard FSRS, luyện phát âm có chấm điểm, đề luyện TCF/DELF và cẩm nang du học.

> Tên website đặt trong `src/lib/site.ts` (metadata, SEO) và `src/components/layout/Logo.tsx` (logo).

## Chạy thử

```bash
npm install
cp .env.example .env.local   # điền khi cần, website vẫn chạy khi để trống
npm run dev                  # http://localhost:3000
```

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run validate` | Kiểm tra toàn bộ nội dung trong `content/` theo schema (tự chạy trước `build`) |
| `npm run build` | Build production (sinh tĩnh mọi bài học) |
| `npm run audio -- --dry-run` | Đếm số câu cần tạo audio và số ký tự |
| `npm run audio` | Tạo mp3 còn thiếu bằng ElevenLabs |

## Công nghệ

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Zod · ts-fsrs · Supabase (tuỳ chọn) · Web Speech API.

- **Không cần tài khoản:** tiến độ, XP, chuỗi ngày học và thẻ ôn tập lưu trong `localStorage`.
- **Có Supabase:** người học đăng nhập Google, tiến độ trên máy được gộp với tài khoản (không mất dữ liệu) rồi đồng bộ tự động.

## Nội dung

Toàn bộ nội dung nằm trong `content/`, viết bằng JSON/Markdown để duyệt qua git diff:

```
content/levels/<a1|a2|b1|b2>/syllabus.json   # khung lộ trình; bài chưa có file hiện "Sắp ra mắt"
content/levels/<level>/lessons/<slug>.json   # bài học (schema: src/lib/content/schema.ts)
content/placement.json                       # bài kiểm tra đầu vào
content/pronunciation.json                   # chủ đề luyện phát âm
content/exams/*.json                         # đề luyện TCF/DELF (tự biên soạn)
content/guides/*.mdx                         # cẩm nang du học (Markdown + frontmatter)
content/rubrics.json                         # barème chấm bài viết / bài nói
content/audio-manifest.json                  # do `npm run audio` sinh ra
```

**Thêm bài mới:** tạo `content/levels/<level>/lessons/<slug>.json` với `slug` trùng một bài trong `syllabus.json`, chạy `npm run validate`, rồi `npm run audio`. Xem `content/levels/a1/lessons/chao-hoi.json` làm mẫu.

## Audio bằng ElevenLabs

1. Tạo API key tại elevenlabs.io → điền `ELEVENLABS_API_KEY` vào `.env.local`.
2. Chọn hai giọng tiếng Pháp (một nữ, một nam) trong Voice Library, copy **Voice ID** vào `ELEVENLABS_VOICE_FEMALE` / `ELEVENLABS_VOICE_MALE`.
3. `npm run audio -- --dry-run` để xem số ký tự (≈ chi phí), rồi `npm run audio`.

File được lưu ở `public/audio/<mã băm>.mp3`, tên file theo (giọng + câu) nên câu đã có audio không bị tạo lại. Câu chưa có mp3 sẽ tự dùng giọng đọc tiếng Pháp của trình duyệt.

## AI chấm bài viết / bài nói (tuỳ chọn)

Mặc định người học tự chấm bài viết và bài nói theo barème DELF/TCF (`content/rubrics.json`), có checklist và bài mẫu. Muốn có thêm nút **AI chấm** (điểm từng tiêu chí, sửa lỗi kèm giải thích tiếng Việt, bản viết lại):

1. Lấy API key tại console.anthropic.com → điền `ANTHROPIC_API_KEY` vào `.env.local` khi dev, hoặc `.env` trên VPS.
2. Khởi động lại app (trên VPS: `docker compose up -d`). Không cần build lại vì khoá chỉ dùng phía máy chủ.

- API: `GET /api/grade` cho biết đã bật chưa; `POST /api/grade` nhận `{ taskId, text }` — máy chủ tự tra đề và barème theo `taskId`, nên người dùng không sửa được đề hay barème.
- Giới hạn chi phí: `AI_GRADE_DAILY_LIMIT` lượt/IP/ngày (mặc định 10) và `AI_GRADE_GLOBAL_LIMIT` lượt/ngày cho cả site (mặc định 100). Bộ đếm nằm trong bộ nhớ, khởi động lại app thì đếm lại.
- Model mặc định `claude-haiku-5-5` (nhanh, rẻ); muốn chấm kỹ hơn thì đặt `AI_GRADE_MODEL=claude-opus-5-5`. Mỗi lượt chấm tốn khoảng vài nghìn token (xem giá tại anthropic.com/pricing).
- Cùng khoá đó bật **mẹo nhớ từ vựng bằng AI** ở phần Từ vựng: `AI_MNEMONIC_DAILY_LIMIT` lượt/IP/ngày (mặc định 40), `AI_MNEMONIC_GLOBAL_LIMIT` lượt/ngày (1500). Mỗi từ chỉ gọi AI một lần, các lần sau dùng bản đã lưu trong bộ nhớ máy chủ.
- Bài nói: chỉ gửi bản ghi chữ (nhận diện giọng nói ngay trên trình duyệt), không gửi file ghi âm; phần phát âm người học tự chấm.

## Bật đăng nhập (Supabase)

1. Tạo project tại supabase.com, chạy SQL trong `supabase/migrations/0001_user_progress.sql` (SQL Editor).
2. Authentication → Providers → bật **Google** (cần Google OAuth Client ID/Secret).
3. Authentication → URL Configuration: thêm `https://<domain>/auth/callback` và `http://localhost:3000/auth/callback` vào Redirect URLs.
4. Điền `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` vào `.env.local` khi dev, và vào `.env` trên VPS.

## Triển khai lên VPS (Docker, cổng 2001)

Cần một VPS Ubuntu/Debian (tối thiểu 1 vCPU, 1 GB RAM — nên thêm swap 2 GB vì bước build Next.js tốn RAM). Website chạy ở **cổng 2001**; mở cổng này trong tường lửa của nhà cung cấp VPS.

**1. Cài Docker trên VPS** (một lần):

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # đăng xuất rồi đăng nhập lại
```

**2. Lấy code và cấu hình:**

```bash
git clone https://github.com/khongmanhpro/tiengphap_maikhoi.git
cd tiengphap_maikhoi
cp .env.example .env
nano .env
```

Trong `.env` đặt tối thiểu:

```
APP_PORT=2001
NEXT_PUBLIC_SITE_URL=http://<IP-VPS>:2001
```

Có tên miền thì đặt `NEXT_PUBLIC_SITE_URL` là địa chỉ thật (vd. `https://tiengphap.example.com`). Muốn bật đăng nhập Google thì điền thêm hai biến Supabase (xem mục trên) và thêm `<NEXT_PUBLIC_SITE_URL>/auth/callback` vào Redirect URLs của Supabase.

**3. Chạy:**

```bash
docker compose up -d --build
```

Mở `http://<IP-VPS>:2001`. Xem log: `docker compose logs -f`.

**Gắn tên miền + HTTPS** — chọn một trong hai:
- VPS đã có Nginx/aaPanel: tạo site cho tên miền, reverse proxy về `http://127.0.0.1:2001`, bật SSL ở đó.
- VPS trống (cổng 80/443 chưa ai dùng): đặt `DOMAIN=<tên-miền>` trong `.env` rồi chạy `docker compose --profile https up -d --build`; Caddy tự xin chứng chỉ Let's Encrypt.

**4. Cập nhật khi có code/bài học mới** (sau khi đã push lên GitHub):

```bash
./deploy/update.sh
```

Ghi chú:
- Biến `NEXT_PUBLIC_*` được đóng vào mã lúc build, nên đổi chúng thì phải build lại (`docker compose up -d --build`).
- File audio mp3 (`public/audio/`) được đóng gói vào image. Tạo audio ở máy cá nhân bằng `npm run audio`, commit cả `public/audio` và `content/audio-manifest.json`, rồi cập nhật VPS. Không cần đặt khoá ElevenLabs trên VPS.
- Không dùng Docker? Có thể chạy trực tiếp bằng Node 22: `npm ci && npm run build`, rồi `cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/ && cp -r content .next/standalone/`, chạy `PORT=2001 node .next/standalone/server.js`, giữ tiến trình bằng PM2 hoặc systemd.

## Lưu ý

- Chấm phát âm dùng Web Speech API: chạy trên Chrome, Edge, Safari; Firefox chưa hỗ trợ.
- Cẩm nang du học có thông tin thủ tục có thể thay đổi — cần đối chiếu Campus France Việt Nam / France-Visas trước khi công bố.
- Đề luyện thi là đề tự biên soạn theo format, không phải đề thi chính thức.
