"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Leaf, LayoutDashboard, Users, Package, TreePine, Image,
  ShoppingCart, Wallet, Sprout, Megaphone, Settings,
  ClipboardList, LogOut, Menu, X, KeyRound
} from "lucide-react";
import { useState } from "react";

const groups = [
  {
    title: "TỔNG QUAN",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    ],
  },
  {
    title: "KINH DOANH",
    items: [
      { label: "Sản phẩm", href: "/admin/san-pham", icon: Package },
      { label: "Đơn hàng", href: "/admin/don-hang", icon: ShoppingCart },
      { label: "Thanh toán", href: "/admin/thanh-toan", icon: Wallet },
      { label: "Banner", href: "/admin/banner", icon: Image },
      { label: "Ảnh trang chủ", href: "/admin/anh-trang-chu", icon: Image },
    ],
  },
  {
    title: "CỘNG ĐỒNG XANH",
    items: [
      { label: "Thành viên", href: "/admin/thanh-vien", icon: Users },
      { label: "Danh mục cây", href: "/admin/cay-trong", icon: TreePine },
      { label: "Cây xanh", href: "/admin/cay-xanh", icon: Sprout },
      { label: "Chiến dịch", href: "/admin/chien-dich", icon: Megaphone },
    ],
  },
  {
    title: "HỆ THỐNG",
    items: [
      { label: "Nhật ký quản trị", href: "/admin/nhat-ky", icon: ClipboardList },
      { label: "Cài đặt", href: "/admin/cai-dat", icon: Settings },
      { label: "Tài khoản & Đổi mật khẩu", href: "/admin/tai-khoan", icon: KeyRound },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-[#173b2b] text-white">
      <Link href="/" className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
        <span className="rounded-xl bg-white/10 p-2"><Leaf size={25} /></span>
        <span>
          <span className="block text-xl font-bold tracking-wide">Cỏ Mềm</span>
          <span className="text-[10px] font-semibold tracking-[.22em] text-emerald-200">ADMINISTRATION</span>
        </span>
      </Link>

      <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
        {groups.map(group => (
          <section key={group.title}>
            <p className="mb-2 px-3 text-[10px] font-bold tracking-[.18em] text-emerald-200/60">{group.title}</p>
            <div className="space-y-1">
              {group.items.map(item => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                      active
                        ? "bg-[#d9edcf] font-semibold text-[#173b2b] shadow-sm"
                        : "text-white/75 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-white/75 hover:bg-red-500/15 hover:text-red-200">
          <LogOut size={18} /> Đăng xuất
        </button>
        <p className="mt-3 px-3 text-[10px] text-white/35">Cỏ Mềm Admin · Management System</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7f2] text-[#20352a] md:flex">
      <aside className="hidden w-[260px] shrink-0 md:fixed md:inset-y-0 md:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button aria-label="Đóng menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" />
          <aside className="absolute inset-y-0 left-0 w-[280px] shadow-2xl">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 z-10 rounded-lg p-2 text-white hover:bg-white/10"><X size={20} /></button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1 md:ml-[260px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#e5ebe1] bg-white/95 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-gray-100 md:hidden"><Menu size={21} /></button>
            <div>
              <p className="text-xs text-gray-400">Cỏ Mềm / Quản trị hệ thống</p>
              <p className="text-sm font-semibold">{groups.flatMap(g => g.items).find(x => x.href === pathname)?.label || "Quản trị"}</p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">● Hệ thống quản trị</span>
        </header>
        <main className="min-h-[calc(100vh-68px)] p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
