import Link from "next/link";

export function Logo({ className = "", variant = "light" }: { className?: string; variant?: "light" | "dark" }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2 ${className}`} aria-label="Mạnh Khôi — trang chủ">
      <span className="relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border-[2.5px] border-ink shadow-[2px_2px_0_0_var(--ink)] transition group-hover:-rotate-6">
        <span className="absolute inset-y-0 left-0 w-1/3 bg-bleu" />
        <span className="absolute inset-y-0 left-1/3 w-1/3 bg-white" />
        <span className="absolute inset-y-0 right-0 w-1/3 bg-rouge" />
        <span className="font-display relative rounded-[5px] bg-white px-[3px] text-[14px] font-extrabold leading-[1.15] tracking-tight text-ink">MK</span>
      </span>
      <span className={`font-display text-xl font-extrabold leading-none tracking-tight ${variant === "dark" ? "text-paper" : ""}`}>
        Mạnh <span className="text-rouge">Khôi</span>
      </span>
    </Link>
  );
}
