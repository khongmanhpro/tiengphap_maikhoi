import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionLoader } from "@/components/vocab/SessionLoader";

export const metadata: Metadata = {
  title: "Học từ vựng",
  robots: { index: false },
};

export default function VocabSessionPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <Suspense>
        <SessionLoader />
      </Suspense>
    </div>
  );
}
