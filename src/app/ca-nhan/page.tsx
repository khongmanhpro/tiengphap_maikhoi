import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileView, type ProfileCourse } from "@/components/profile/ProfileView";
import { getCourseOrder, getExams, getLevelTest } from "@/lib/content";
import { isQuestionPart, LEVELS } from "@/lib/content/schema";

export const metadata: Metadata = {
  title: "Trang cá nhân",
  robots: { index: false },
};

export default function ProfilePage() {
  const order = getCourseOrder();
  const course: ProfileCourse = {
    levels: LEVELS.map((level) => ({ level, lessons: order.filter((l) => l.level === level).map((l) => l.key), hasTest: Boolean(getLevelTest(level)) })),
    exams: getExams().map((e) => ({ slug: e.slug, title: e.title, tasks: e.parts.flatMap((p) => (isQuestionPart(p) ? [] : p.tasks.map((t) => t.id))) })),
  };
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Suspense>
        <ProfileView course={course} />
      </Suspense>
    </div>
  );
}
