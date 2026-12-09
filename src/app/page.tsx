import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass, Headphones, Layers, Mic, ClipboardCheck, Plane } from "lucide-react";
import { MetroLine } from "@/components/home/MetroLine";
import { TodayPanel } from "@/components/home/TodayPanel";
import { getAllLessons, getCourseOrder } from "@/lib/content";

const FEATURES = [
  { icon: Headphones, title: "Nghe giọng Pháp chuẩn", text: "Mọi từ, mọi câu đều có audio. Bấm 🐌 để nghe chậm.", color: "bg-bleu-soft", tilt: "-rotate-1" },
  { icon: Layers, title: "Flashcard thông minh", text: "Thuật toán FSRS nhắc bạn ôn đúng lúc sắp quên.", color: "bg-beurre-soft", tilt: "rotate-1" },
  { icon: Mic, title: "Luyện phát âm", text: "Nói vào micro, máy nghe và chỉ ra từ bạn đọc chưa chuẩn.", color: "bg-rouge-soft", tilt: "-rotate-2" },
  { icon: ClipboardCheck, title: "Đề luyện TCF/DELF", text: "Làm đề theo format thật, có bấm giờ và chấm điểm.", color: "bg-menthe-soft", tilt: "rotate-2" },
  { icon: Compass, title: "Giải thích bằng tiếng Việt", text: "So sánh với tiếng Việt, mẹo riêng cho lỗi người Việt hay mắc.", color: "bg-bleu-soft", tilt: "rotate-1" },
  { icon: Plane, title: "Cẩm nang du học", text: "Campus France, visa, nhà ở, CAF — chuẩn bị từ A đến Z.", color: "bg-beurre-soft", tilt: "-rotate-1" },
];

const HOURS = [
  { level: "A1", hours: "60–100 giờ", note: "Tự giới thiệu, sinh hoạt cơ bản" },
  { level: "A2", hours: "~200 giờ", note: "Kể chuyện, xoay xở hằng ngày" },
  { level: "B1", hours: "~400 giờ", note: "Sống tự lập ở Pháp" },
  { level: "B2", hours: "~600 giờ", note: "Đủ điều kiện nhiều chương trình đại học" },
];

export default function Home() {
  const lessonCount = getAllLessons().length;
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 md:grid-cols-[1.15fr_1fr] md:pt-16">
          <div>
            <span className="chip animate-rise bg-beurre">🇫🇷 Miễn phí · Không cần đăng ký</span>
            <h1 className="font-display animate-rise mt-5 text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl" style={{ animationDelay: "80ms" }}>
              Từ <span className="font-hand font-normal text-bleu">«&nbsp;Bonjour&nbsp;»</span>
              <br />
              đến <span className="highlight">giảng đường</span>
              <br />
              nước Pháp.
            </h1>
            <p className="animate-rise mt-5 max-w-lg text-lg leading-relaxed text-ink-soft" style={{ animationDelay: "160ms" }}>
              Lộ trình tiếng Pháp A1 → B2 cho người Việt bắt đầu từ con số 0. Mỗi ngày 15 phút, có audio, bài tập vui và đề luyện TCF/DELF để chuẩn bị hồ sơ du học.
            </p>
            <div className="animate-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
              <Link href="/bai-hoc/a1/bang-chu-cai-phat-am" className="btn btn-primary">
                Bắt đầu từ số 0 <ArrowRight size={18} />
              </Link>
              <Link href="/kiem-tra-dau-vao" className="btn btn-ghost">
                Kiểm tra trình độ
              </Link>
            </div>
          </div>

          {/* Bố cục sticker + dải ảnh kiểu photobooth */}
          <div className="relative mx-auto h-[380px] w-full max-w-[440px] sm:h-[400px]">
            <figure className="absolute right-1 top-0 w-[46%] max-w-[184px] rotate-3 rounded-lg border-[2.5px] border-ink bg-white p-2 pb-1 shadow-[5px_5px_0_0_var(--ink)] animate-rise">
              <span className="absolute -top-3 left-1/2 h-6 w-16 -translate-x-1/2 -rotate-2 rounded-sm bg-beurre/80" aria-hidden />
              <Image
                src="/images/manh-khoi.jpg"
                alt="Ảnh nhóm Mạnh Khôi"
                width={360}
                height={638}
                priority
                sizes="184px"
                className="h-auto w-full rounded-[4px]"
              />
              <figcaption className="font-hand py-1 text-center text-lg leading-tight text-ink">On apprend ensemble&nbsp;!</figcaption>
            </figure>
            <div className="sticker absolute left-0 top-6 z-10 w-[54%] -rotate-3 bg-card p-4 sm:p-5 animate-rise" style={{ animationDelay: "200ms" }} aria-hidden>
              <div className="text-xs font-bold uppercase tracking-wider text-ink-soft">Bài 3 · A1</div>
              <div className="font-display mt-1 text-xl font-extrabold leading-tight sm:text-2xl">Je m&apos;appelle Linh.</div>
              <div className="mt-1 text-ink-soft">Tôi tên là Linh.</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="chip bg-bleu-soft">/ʒə ma.pɛl/</span>
                <span className="chip bg-menthe-soft">+10 XP</span>
              </div>
            </div>
            <div className="sticker absolute bottom-20 left-3 z-10 hidden w-[52%] rotate-2 bg-beurre p-4 animate-rise sm:block" style={{ animationDelay: "320ms" }} aria-hidden>
              <div className="font-hand text-lg leading-snug sm:text-xl">« Petit à petit, l&apos;oiseau fait son nid. »</div>
              <div className="mt-1 text-sm">Kiến tha lâu đầy tổ 🐦</div>
            </div>
            <div className="sticker absolute bottom-1 right-4 z-10 flex items-center gap-3 bg-rouge px-4 py-3 text-white animate-rise" style={{ animationDelay: "440ms" }} aria-hidden>
              <span className="text-2xl animate-wiggle">🔥</span>
              <div>
                <div className="font-display text-xl font-extrabold leading-none">7 ngày</div>
                <div className="text-xs opacity-90">chuỗi học liên tiếp</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TodayPanel course={getCourseOrder()} />

      {/* LỘ TRÌNH */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="sticker bg-card px-5 py-8 sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Tuyến học của bạn</h2>
              <p className="mt-1 text-ink-soft">4 ga, một đích đến: hồ sơ du học với chứng chỉ B2.</p>
            </div>
            <Link href="/lo-trinh" className="btn btn-beurre btn-sm">
              Xem toàn bộ lộ trình <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-10">
            <MetroLine />
          </div>
          <p className="mt-8 text-center text-sm text-ink-soft">
            Hiện có <strong className="text-ink">{lessonCount} bài học</strong> hoàn chỉnh · bài mới được bổ sung liên tục
          </p>
        </div>
      </section>

      {/* TÍNH NĂNG */}
      <section className="mx-auto mt-20 max-w-6xl px-4">
        <h2 className="font-display text-center text-3xl font-extrabold sm:text-4xl">
          Học kiểu <span className="text-rouge">không chán</span>
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className={`sticker ${f.color} ${f.tilt} p-6 transition hover:rotate-0 hover:-translate-y-1`}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-ink bg-card">
                <f.icon size={24} />
              </span>
              <h3 className="font-display mt-4 text-xl font-extrabold">{f.title}</h3>
              <p className="mt-1 text-ink-soft">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MẤT BAO LÂU */}
      <section className="mx-auto mt-20 max-w-6xl px-4">
        <div className="grid gap-8 md:grid-cols-[1fr_1.3fr] md:items-center">
          <div>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Mất bao lâu để đạt B2?</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">
              Theo khung tham chiếu châu Âu (CEFR), người mới thường cần khoảng 500–650 giờ học có hướng dẫn để lên B2. Học đều 1,5–2 giờ mỗi ngày, bạn có thể đạt B2 trong khoảng 12–18 tháng.
            </p>
            <p className="font-hand mt-3 text-xl text-bleu">Con số ước tính — quan trọng nhất là học đều mỗi ngày!</p>
          </div>
          <ol className="space-y-3">
            {HOURS.map((h, i) => (
              <li key={h.level} className="sticker-sm flex items-center gap-4 bg-card p-4" style={{ marginLeft: `${i * 4}%` }}>
                <span className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-paper-2 text-lg font-extrabold">{h.level}</span>
                <div className="flex-1">
                  <div className="font-bold">{h.hours}</div>
                  <div className="text-sm text-ink-soft">{h.note}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-20 max-w-6xl px-4">
        <div className="sticker relative overflow-hidden bg-bleu px-6 py-12 text-center text-white sm:px-12">
          <div className="absolute -left-6 -top-6 h-28 w-28 rounded-full border-[3px] border-ink bg-beurre" aria-hidden />
          <div className="absolute -bottom-8 -right-4 h-32 w-32 rotate-12 rounded-3xl border-[3px] border-ink bg-rouge" aria-hidden />
          <h2 className="font-display relative text-3xl font-extrabold sm:text-4xl">Chưa biết mình ở trình độ nào?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/85">32 câu hỏi có cả phần nghe, khoảng 10 phút. Chúng tôi sẽ gợi ý bạn nên bắt đầu từ đâu.</p>
          <Link href="/kiem-tra-dau-vao" className="btn btn-beurre relative mt-7">
            Làm bài kiểm tra đầu vào <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
