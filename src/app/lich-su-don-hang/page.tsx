"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf, ArrowLeft, ShoppingBag, RefreshCw, LoaderCircle, Package } from "lucide-react";

type OrderItem = {
  id: string;
  productName: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

type Order = {
  id: string;
  orderCode: string;
  status: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  recipientName: string;
  phone: string;
  address: string;
  createdAt: string;
  items: OrderItem[];
  payments: { method: string; status: string; amount: number }[];
};

const statusNames: Record<string, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPED: "Đang giao hàng",
  DELIVERED: "Đã giao hàng",
  CANCELLED: "Đã hủy",
};

const paymentNames: Record<string, string> = {
  COD: "Thanh toán khi nhận hàng",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
  MOMO: "Ví MoMo",
  VNPAY: "VNPay",
};

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/orders", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        window.location.href = "/";
        return;
      }
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể tải đơn hàng.");
      setOrders(result.orders || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const money = (value: number) => `${Number(value || 0).toLocaleString("vi-VN")}đ`;
  const date = (value: string) => new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh"
  }).format(new Date(value));

  return (
    <main className="min-h-screen bg-[#f7f9f4] text-[#203b2b]">
      <header className="border-b border-[#e6ecdf] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold"><Leaf className="text-[#568447]"/> Cỏ Mềm</Link>
          <Link href="/tai-khoan" className="flex items-center gap-2 text-sm text-[#55734e]"><ArrowLeft size={17}/> Tài khoản</Link>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold tracking-widest text-[#78965e]">MUA SẮM CỦA BẠN</p>
            <h1 className="mt-2 text-3xl font-semibold">Lịch sử đơn hàng</h1>
            <p className="mt-2 text-sm text-[#7d8978]">Theo dõi trạng thái và thông tin các đơn đã đặt.</p>
          </div>
          <button onClick={load} className="flex items-center gap-2 rounded-full border border-[#dce6d6] bg-white px-4 py-2.5 text-sm"><RefreshCw size={16}/> Làm mới</button>
        </div>
        {loading && <div className="flex min-h-56 items-center justify-center gap-3 text-[#638451]"><LoaderCircle className="animate-spin"/> Đang tải đơn hàng...</div>}
        {!loading && error && <div className="mt-8 rounded-2xl bg-white p-8 text-center text-red-700">{error}<button onClick={load} className="ml-3 underline">Thử lại</button></div>}
        {!loading && !error && orders.length === 0 && <div className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white px-6 py-16 text-center">
          <ShoppingBag className="mx-auto text-[#91a783]" size={42}/>
          <h2 className="mt-4 text-lg font-semibold">Bạn chưa có đơn hàng nào</h2>
          <p className="mt-2 text-sm text-[#899486]">Các đơn hàng bạn đặt sẽ được hiển thị tại đây.</p>
          <Link href="/" className="mt-5 inline-flex rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">Khám phá sản phẩm</Link>
        </div>}
        {!loading && orders.length > 0 && <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <section key={order.id} className="overflow-hidden rounded-3xl border border-[#e5ebdf] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0e9] px-6 py-5">
                <div>
                  <p className="text-xs text-[#899486]">MÃ ĐƠN HÀNG</p>
                  <p className="mt-1 font-bold">{order.orderCode}</p>
                  <p className="mt-1 text-xs text-[#899486]">{date(order.createdAt)}</p>
                </div>
                <span className={`rounded-full px-4 py-2 text-sm font-semibold ${order.status === "CANCELLED" ? "bg-red-50 text-red-700" : order.status === "DELIVERED" ? "bg-green-100 text-green-800" : "bg-[#edf4e8] text-[#456b3d]"}`}>
                  {statusNames[order.status] || order.status}
                </span>
              </div>
              <div className="divide-y divide-[#edf0e9] px-6">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 py-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f3f6ef]">
                      {item.imageUrl ? <img src={item.imageUrl} alt={item.productName} className="h-full w-full object-cover"/> : <Package className="text-[#91a783]"/>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{item.productName}</p>
                      <p className="mt-1 text-sm text-[#899486]">{money(item.unitPrice)} × {item.quantity}</p>
                    </div>
                    <p className="shrink-0 font-semibold">{money(item.lineTotal)}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-4 border-t border-[#edf0e9] bg-[#fbfcf9] px-6 py-5 sm:grid-cols-2">
                <div className="text-sm">
                  <p className="font-semibold">Thông tin nhận hàng</p>
                  <p className="mt-2">{order.recipientName} · {order.phone}</p>
                  <p className="mt-1 text-[#899486]">{order.address}</p>
                  <p className="mt-2 text-[#899486]">Thanh toán: {paymentNames[order.payments?.[0]?.method] || order.payments?.[0]?.method || "Chưa có thông tin"}</p>
                </div>
                <div className="space-y-2 text-sm sm:text-right">
                  <p className="flex justify-between sm:justify-end sm:gap-8"><span className="text-[#899486]">Tạm tính</span><span>{money(order.subtotal)}</span></p>
                  <p className="flex justify-between sm:justify-end sm:gap-8"><span className="text-[#899486]">Phí vận chuyển</span><span>{money(order.shippingFee)}</span></p>
                  <p className="flex justify-between text-lg font-bold text-[#315d3e] sm:justify-end sm:gap-8"><span>Tổng cộng</span><span>{money(order.total)}</span></p>
                </div>
              </div>
            </section>
          ))}
        </div>}
      </div>
    </main>
  );
}
