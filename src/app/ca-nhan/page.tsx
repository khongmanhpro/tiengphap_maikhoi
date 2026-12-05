import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = {
  title: "Trang cá nhân",
  robots: { index: false },
};

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Suspense>
        <ProfileView />
      </Suspense>
    </div>
  );
}
