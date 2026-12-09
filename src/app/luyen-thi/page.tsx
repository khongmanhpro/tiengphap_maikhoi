import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Headphones, BookOpen, PenLine, Mic, Puzzle } from "lucide-react";
import { getExams } from "@/lib/content";
import { isQuestionPart, type Exam } from "@/lib/content/schema";
import { ExamBest } from "@/components/exam/ExamBest";

export const metadata: Metadata = {
  title: "Đề luyện thi TCF & DELF miễn phí",
  description: "Làm đề luyện TCF, DELF B1 và DELF B2 đủ 4 kỹ năng theo format thật, có bấm giờ, chấm điểm và giải thích bằng tiếng Việt — chuẩn bị hồ sơ du học Pháp.",
  alternates: { canonical: "/luyen-thi" },
};

const GROUPS: { id: string; title: string; note: string; match: (e: Exam) => boolean }[] = [
  {
    id: "tcf",
    title: "TCF",
    note: "Một bài thi cho mọi trình độ: câu hỏi khó dần từ A1 đến C2, kết quả quy ra điểm 100–699.",
    match: (e) => e.exam === "tcf",
  },
  {
    id: "delf-b1",
    title: "DELF B1",
    note: "Cấp tối thiểu thường gặp cho các chương trình dự bị và nhiều hồ sơ học nghề.",
    match: (e) => e.exam === "delf" && e.level === "B1",
  },
  {
    id: "delf-b2",
    title: "DELF B2",
    note: "Cấp phổ biến nhất để vào đại học Pháp học bằng tiếng Pháp.",
    match: (e) => e.exam === "delf" && e.level !== "B1",
  },
];

function ExamCard({ e }: { e: Exam }) {
  const qCount = e.parts.reduce((n, p) => n + (isQuestionPart(p) ? p.items.reduce((m, it) => m + it.questions.length, 0) : 0), 0);
  const taskIds = e.parts.flatMap((p) => (isQuestionPart(p) ? [] : p.tasks.map((t) => t.id)));
  const has = (k: string) => e.parts.some((p) => p.kind === k);
  return (
    <li>
      <Link href={`/luyen-thi/${e.slug}`} className="sticker group flex h-full flex-col bg-card p-6 transition hover:-translate-y-1">
        <div className="flex items-center gap-2">
          <span className={`chip ${e.exam === "tcf" ? "bg-bleu text-white" : "bg-rouge text-white"}`}>{e.exam.toUpperCase()}</span>
          <span className="chip">{e.level}</span>
        </div>
        <h3 className="font-display mt-3 text-xl font-extrabold">{e.title}</h3>
        <p className="mt-1 flex-1 text-sm text-ink-soft">{e.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold text-ink-soft">
          <span className="inline-flex items-center gap-1">
            <Clock size={15} /> {e.minutes} phút
          </span>
          {qCount > 0 && <span>{qCount} câu</span>}
          {taskIds.length > 0 && <span>{taskIds.length} đề viết/nói</span>}
          {has("listening") && <Headphones size={16} aria-label="Nghe" />}
          {has("grammar") && <Puzzle size={16} aria-label="Cấu trúc ngôn ngữ" />}
          {has("reading") && <BookOpen size={16} aria-label="Đọc" />}
          {has("writing") && <PenLine size={16} aria-label="Viết" />}
          {has("speaking") && <Mic size={16} aria-label="Nói" />}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <ExamBest slug={e.slug} taskIds={taskIds} />
          <ArrowRight className="shrink-0 transition group-hover:translate-x-1" />
        </div>
      </Link>
    </li>
  );
}

export default function ExamsPage() {
  const exams = getExams();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Luyện thi TCF & DELF</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft">
        Đề tự biên soạn theo format kỳ thi thật. Phần nghe và đọc được chấm tự động; phần viết và nói có barème để tự chấm, bài mẫu, và AI chấm chi tiết khi máy chủ bật tính năng này.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="sticker-sm bg-bleu-soft p-5">
          <h2 className="font-display text-xl font-extrabold">TCF là gì?</h2>
          <p className="mt-1 text-sm leading-relaxed">
            Bài test đánh giá trình độ (A1→C2) trong một lần thi, kết quả có giá trị 2 năm. Campus France thường chấp nhận TCF TP hoặc TCF DAP cho hồ sơ du học.
          </p>
        </div>
        <div className="sticker-sm bg-rouge-soft p-5">
          <h2 className="font-display text-xl font-extrabold">DELF/DALF là gì?</h2>
          <p className="mt-1 text-sm leading-relaxed">
            Văn bằng theo từng cấp, đỗ là có giá trị vĩnh viễn. Nhiều trường yêu cầu DELF B2 trở lên cho chương trình học bằng tiếng Pháp.
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm">
        <Link href="/cam-nang/chon-chung-chi" className="font-semibold text-bleu underline">
          So sánh chi tiết: nên chọn TCF hay DELF? →
        </Link>
      </p>

      {GROUPS.map((g) => {
        const list = exams.filter((e) => g.match(e));
        if (!list.length) return null;
        return (
          <section key={g.id} className="mt-12">
            <h2 className="font-display text-2xl font-extrabold">{g.title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{g.note}</p>
            <ul className="mt-4 grid gap-5 md:grid-cols-2">
              {list.map((e) => (
                <ExamCard key={e.slug} e={e} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
