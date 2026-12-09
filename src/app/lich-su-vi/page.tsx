"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf, ArrowLeft, Droplets, RefreshCw, LoaderCircle, History } from "lucide-react";

type Transaction = {
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string | null;
  createdAt: string;
};

type Account = {
  waterBalance: number;
  totalWaterEarned: number;
  walletTransactions: Transaction[];
};

const names: Record<string, string> = {
  REGISTER_BONUS: "Thưởng đăng ký",
  LOGIN_BONUS: "Thưởng đăng nhập",
  DAILY_CHECKIN: "Điểm danh hằng ngày",
  SHARE_REWARD: "Thưởng chia sẻ",
  PURCHASE_REWARD: "Thưởng mua hàng",
  WATER_SENT: "Gửi nước tưới cây",
  ADMIN_ADJUSTMENT: "Điều chỉnh từ quản trị",
  REFUND_REVERSAL: "Hoàn trả giao dịch",
};

export default function WalletHistoryPage() {
  const [data, setData] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/account/summary", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.href = "/";
        return;
      }
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể tải lịch sử.");
      setData(result.user);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const date = (value: string) => new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh"
  }).format(new Date(value));

  return (
    <main className="min-h-screen bg-[#f7f9f4] text-[#203b2b]">
      <header className="border-b border-[#e6ecdf] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold"><Leaf className="text-[#568447]" /> Cỏ Mềm</Link>
          <Link href="/tai-khoan" className="flex items-center gap-2 text-sm text-[#55734e]"><ArrowLeft size={17}/> Tài khoản</Link>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold tracking-widest text-[#78965e]">VÍ CỦA BẠN</p>
            <h1 className="mt-2 text-3xl font-semibold">Lịch sử giọt nước</h1>
            <p className="mt-2 text-sm text-[#7d8978]">Theo dõi giọt nước nhận được và đã sử dụng.</p>
          </div>
          <button onClick={load} className="flex items-center gap-2 rounded-full border border-[#dce6d6] bg-white px-4 py-2.5 text-sm"><RefreshCw size={16}/> Làm mới</button>
        </div>

        {loading && <div className="flex min-h-56 items-center justify-center gap-3 text-[#638451]"><LoaderCircle className="animate-spin"/> Đang tải dữ liệu...</div>}
        {!loading && error && <div className="mt-8 rounded-2xl bg-white p-8 text-center text-red-700">{error}<button onClick={load} className="ml-3 underline">Thử lại</button></div>}
        {!loading && data && <>
          <section className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-[#315d3e] p-6 text-white">
              <p className="flex items-center gap-2 text-sm text-white/75"><Droplets size={18}/> Số dư hiện tại</p>
              <p className="mt-3 text-4xl font-bold">{data.waterBalance.toLocaleString("vi-VN")}</p>
              <p className="mt-1 text-sm text-white/70">giọt nước</p>
            </div>
            <div className="rounded-3xl border border-[#e5ebdf] bg-white p-6">
              <p className="flex items-center gap-2 text-sm text-[#78965e]"><History size={18}/> Tổng giọt đã tích lũy</p>
              <p className="mt-3 text-4xl font-bold text-[#315d3e]">{data.totalWaterEarned.toLocaleString("vi-VN")}</p>
              <p className="mt-1 text-sm text-[#899486]">Tổng phần thưởng đã nhận</p>
            </div>
          </section>
          <section className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white p-6">
            <h2 className="text-lg font-semibold">Các giao dịch gần đây</h2>
            {data.walletTransactions.length === 0 ? <p className="py-12 text-center text-sm text-[#899486]">Bạn chưa có giao dịch nào.</p> :
              <div className="mt-4 divide-y divide-[#edf0e9]">
                {data.walletTransactions.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <p className="font-semibold">{names[item.type] || item.type}</p>
                      <p className="mt-1 text-sm text-[#899486]">{item.description || "Giao dịch giọt nước"}</p>
                      <p className="mt-1 text-xs text-[#a0a99a]">{date(item.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${item.amount >= 0 ? "text-[#568447]" : "text-red-600"}`}>{item.amount > 0 ? "+" : ""}{item.amount} giọt</p>
                      <p className="mt-1 text-xs text-[#899486]">Còn lại: {item.balanceAfter} giọt</p>
                    </div>
                  </div>
                ))}
              </div>}
            <p className="mt-4 text-xs text-[#9aa394]">Trang hiện hiển thị tối đa 20 giao dịch gần nhất.</p>
          </section>
        </>}
      </div>
    </main>
  );
}
