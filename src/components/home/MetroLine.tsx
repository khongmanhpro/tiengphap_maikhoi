import Link from "next/link";

const STOPS = [
  { level: "a1", label: "A1", name: "Khởi đầu", color: "var(--menthe)" },
  { level: "a2", label: "A2", name: "Sơ cấp", color: "var(--bleu)" },
  { level: "b1", label: "B1", name: "Trung cấp", color: "var(--beurre)" },
  { level: "b2", label: "B2", name: "Sẵn sàng du học", color: "var(--rouge)" },
];

/** Lộ trình vẽ như một tuyến metro Paris */
export function MetroLine({ compact = false }: { compact?: boolean }) {
  return (
    <div className="relative">
      <div className="absolute left-[12.5%] right-[12.5%] top-[24px] h-3 rounded-full border-2 border-ink bg-[linear-gradient(90deg,var(--menthe),var(--bleu),var(--beurre),var(--rouge))]" />
      <ol className="relative grid grid-cols-4">
        {STOPS.map((s, i) => (
          <li key={s.level} className="animate-rise flex flex-col items-center text-center" style={{ animationDelay: `${150 + i * 120}ms` }}>
            <Link
              href={`/lo-trinh#${s.level}`}
              className="font-display flex h-[60px] w-[60px] items-center justify-center rounded-full border-[3px] border-ink bg-card text-xl font-extrabold shadow-[0_4px_0_0_var(--ink)] transition hover:-translate-y-1"
              style={{ boxShadow: `inset 0 0 0 5px ${s.color}, 0 4px 0 0 var(--ink)` }}
            >
              {s.label}
            </Link>
            {!compact && <span className="mt-2 text-xs font-semibold text-ink-soft sm:text-sm">{s.name}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
