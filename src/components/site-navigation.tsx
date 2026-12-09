"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ShoppingBag, UserRound } from "lucide-react";

const links = [
  { label: "Trang chủ", href: "/" },
  { label: "Sản phẩm", href: "/#products" },
  { label: "Chương trình xanh", href: "/#campaign" },
  { label: "Vườn cây", href: "/#trees" },
  { label: "Trồng cây", href: "/trong-cay" },
  { label: "Cây của tôi", href: "/cay-cua-toi" },
  { label: "Tưới cây", href: "/tuoi-cay" },
  { label: "Lịch sử đơn hàng", href: "/lich-su-don-hang" },
  { label: "Lịch sử ví", href: "/lich-su-vi" },
];

export default function SiteNavigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (pathname === "/" || pathname.startsWith("/admin")) return null;

  return (
    <header className="sticky top-0 z-50 border-b border-[#e5eadf] bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-end gap-4 px-5 py-3">


        <nav className="hidden flex-1 items-center justify-center gap-4 text-sm font-medium xl:flex">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap transition hover:text-[#719451] ${
                pathname === item.href ? "font-bold text-[#315d3e]" : "text-[#52634f]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <Link href="/gio-hang" title="Giỏ hàng" className="rounded-full border border-[#e5eadf] p-2 text-[#52734b] hover:bg-[#f2f6ef]">
            <ShoppingBag size={19} />
          </Link>
          <Link href="/tai-khoan" title="Tài khoản" className="rounded-full border border-[#e5eadf] p-2 text-[#52734b] hover:bg-[#f2f6ef]">
            <UserRound size={19} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="rounded-xl border border-[#e5eadf] p-2 text-[#315d3e] lg:hidden"
          aria-label={open ? "Đóng menu" : "Mở menu"}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className="hidden lg:block xl:hidden">
        <nav className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-5 gap-y-3 px-5 pb-4 text-sm font-medium text-[#52634f]">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-[#719451]">
              {item.label}
            </Link>
          ))}
          <Link href="/gio-hang">Giỏ hàng</Link>
          <Link href="/tai-khoan">Tài khoản</Link>
        </nav>
      </div>

      {open && (
        <nav className="border-t border-[#e5eadf] bg-white px-5 py-4 lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-medium text-[#52634f] hover:bg-[#f2f6ef]"
              >
                {item.label}
              </Link>
            ))}
            <Link href="/gio-hang" onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-sm font-medium text-[#52634f] hover:bg-[#f2f6ef]">
              Giỏ hàng
            </Link>
            <Link href="/tai-khoan" onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-sm font-medium text-[#52634f] hover:bg-[#f2f6ef]">
              Tài khoản
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
