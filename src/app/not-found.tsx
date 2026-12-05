import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <div className="font-display text-8xl font-extrabold text-rouge">404</div>
      <h1 className="font-display mt-2 text-3xl font-extrabold">Oups ! Trang này không tồn tại.</h1>
      <p className="mt-2 text-ink-soft">Có lẽ bạn đã đi nhầm ga metro rồi.</p>
      <Link href="/" className="btn btn-primary mt-8">
        Về trang chủ
      </Link>
    </div>
  );
}
