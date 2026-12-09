"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users, ShieldCheck, TreePine, Sprout, ReceiptText, Droplets,
  RefreshCw, Leaf, ArrowUpRight
} from "lucide-react";
import Link from "next/link";

type DashboardData = {
  admin: { fullName: string; email: string; role: string };
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalTrees: number;
    completedTrees: number;
    totalTransactions: number;
    totalWaterEarned: number;
  };
};

const cards = [
  { key: "totalUsers", label: "Tổng thành viên", icon: Users, note: "Tài khoản trên hệ thống" },
  { key: "activeUsers", label: "Thành viên hoạt động", icon: ShieldCheck, note: "Tài khoản đang hoạt động" },
  { key: "totalTrees", label: "Tổng số cây", icon: TreePine, note: "Cây của cộng đồng" },
  { key: "completedTrees", label: "Cây đã hoàn thành", icon: Sprout, note: "Đạt mốc trưởng thành" },
  { key: "totalTransactions", label: "Giao dịch ví", icon: ReceiptText, note: "Lịch sử giao dịch giọt nước" },
  { key: "totalWaterEarned", label: "Tổng giọt nước đã nhận", icon: Droplets, note: "Tổng tích lũy thành viên" },
] as const;

const shortcuts = [
  { title: "Quản lý sản phẩm", desc: "Sản phẩm, tồn kho và chương trình xanh", href: "/admin/san-pham", icon: Leaf },
  { title: "Quản lý đơn hàng", desc: "Theo dõi và cập nhật trạng thái đơn", href: "/admin/don-hang", icon: ReceiptText },
  { title: "Quản lý thành viên", desc: "Tài khoản, vai trò và trạng thái", href: "/admin/thanh-vien", icon: Users },
  { title: "Danh mục cây trồng", desc: "Quản lý cây theo khu vực", href: "/admin/cay-trong", icon: TreePine },
  { title: "Ảnh trang chủ", desc: "Thay đổi hình minh họa cạnh khẩu hiệu", href: "/admin/anh-trang-chu", icon: Leaf },
];

const number = (value: number) => Number(value || 0).toLocaleString("vi-VN");

export default function AdminPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/overview", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể tải dữ liệu.");
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  return (
    <div className="mx-auto max-w-[1500px]">
      <section className="mb-7 overflow-hidden rounded-3xl bg-gradient-to-r from-[#173b2b] to-[#39734a] p-6 text-white shadow-sm md:p-9">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-medium text-emerald-100">TRUNG TÂM ĐIỀU HÀNH CỎ MỀM</p>
            <h1 className="text-2xl font-bold md:text-3xl">Tổng quan hệ thống</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
              Theo dõi hoạt động kinh doanh, cộng đồng thành viên và hành trình phát triển cây xanh.
            </p>
            {data && <p className="mt-4 text-sm text-emerald-100">Xin chào, {data.admin.fullName}</p>}
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-2xl border border-white/15 bg-white/10 p-4 sm:block">
              <Leaf size={34} />
            </div>
            <button onClick={loadDashboard} disabled={loading} className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#245338] hover:bg-emerald-50 disabled:opacity-60">
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Làm mới
            </button>
          </div>
        </div>
      </section>

      {loading && <div className="rounded-2xl border border-[#e3e9df] bg-white p-8 text-sm text-gray-500">Đang tải dữ liệu trực tiếp từ hệ thống...</div>}

      {!loading && error && (
        <div className="rounded-2xl border border-red-200 bg-white p-6">
          <p className="font-semibold text-red-700">{error}</p>
          <button onClick={loadDashboard} className="mt-4 rounded-xl bg-[#245338] px-4 py-2 text-sm text-white">Thử tải lại</button>
        </div>
      )}

      {!loading && data && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Chỉ số hoạt động</h2>
              <p className="mt-1 text-sm text-gray-500">Số liệu hiện có trong cơ sở dữ liệu</p>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">Đã xác thực · {data.admin.role}</span>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map(card => {
              const Icon = card.icon;
              return (
                <article key={card.key} className="rounded-2xl border border-[#e5ebe1] bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-500">{card.label}</p>
                      <p className="mt-3 text-3xl font-bold tracking-tight text-[#203b2b]">{number(data.stats[card.key])}</p>
                    </div>
                    <span className="rounded-xl bg-[#edf5e9] p-3 text-[#39734a]"><Icon size={22} /></span>
                  </div>
                  <p className="mt-4 text-xs text-gray-400">{card.note}</p>
                </article>
              );
            })}
          </section>

          <section className="mt-8">
            <div className="mb-4">
              <h2 className="text-lg font-bold">Truy cập nhanh</h2>
              <p className="mt-1 text-sm text-gray-500">Các khu vực quản lý thường xuyên sử dụng</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shortcuts.map(item => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} className="group rounded-2xl border border-[#e5ebe1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span className="rounded-xl bg-[#edf5e9] p-3 text-[#39734a]"><Icon size={21} /></span>
                      <ArrowUpRight size={18} className="text-gray-300 transition group-hover:text-[#39734a]" />
                    </div>
                    <h3 className="mt-4 font-bold">{item.title}</h3>
                    <p className="mt-1 text-sm leading-5 text-gray-500">{item.desc}</p>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="mt-8 rounded-2xl border border-[#e5ebe1] bg-white p-5 md:p-6">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><ShieldCheck size={21} /></span>
              <div>
                <h2 className="font-bold">Thông tin phiên quản trị</h2>
                <p className="text-sm text-gray-500">{data.admin.email}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-gray-500">
              Dashboard sử dụng dữ liệu từ API quản trị. Các chỉ số chưa được kết nối sẽ không hiển thị số liệu giả.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
