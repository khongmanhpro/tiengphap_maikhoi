import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-20 border-t-[2.5px] border-ink bg-ink pb-24 text-paper md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div>
          <Logo variant="dark" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/70">
            Học tiếng Pháp miễn phí từ con số 0 đến B2 — dành cho bạn trẻ Việt Nam đang mơ về giảng đường nước Pháp.
          </p>
          <p className="font-hand mt-3 text-lg text-beurre">Petit à petit, l&apos;oiseau fait son nid.</p>
        </div>
        <FooterCol title="Học" links={[["/lo-trinh", "Lộ trình A1→B2"], ["/kiem-tra-dau-vao", "Kiểm tra đầu vào"], ["/on-tap", "Flashcard ôn tập"], ["/phat-am", "Luyện phát âm"]]} />
        <FooterCol title="Tra cứu" links={[["/ngu-phap", "Ngữ pháp A1→B2"], ["/chia-dong-tu", "Chia động từ"], ["/tu-vung", "Học từ vựng"], ["/tu-vung/giong-tu", "Luyện giống le/la"]]} />
        <FooterCol title="Thi cử" links={[["/luyen-thi", "Đề luyện TCF/DELF"], ["/kiem-tra/a1", "Kiểm tra cuối cấp"], ["/cam-nang/chon-chung-chi", "Chọn TCF hay DELF?"]]} />
        <FooterCol title="Du học" links={[["/cam-nang", "Cẩm nang du học"], ["/cam-nang/quy-trinh-campus-france", "Quy trình Campus France"], ["/cam-nang/visa-du-hoc", "Visa du học"]]} />
      </div>
      <div className="border-t border-paper/15 py-5 text-center text-xs text-paper/50">
        © {new Date().getFullYear()} Mạnh Khôi · Nội dung miễn phí cho mục đích học tập
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="font-display mb-3 text-lg font-bold text-beurre">{title}</h3>
      <ul className="space-y-2 text-sm text-paper/80">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="hover:text-paper hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
