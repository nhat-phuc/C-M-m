"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, PackageCheck } from "lucide-react";

type Order = {
  id: string;
  orderCode: string;
  status: string;
  total: number;
  recipientName: string;
  phone: string;
  address: string;
  createdAt: string;
  items: { productName: string; quantity: number; unitPrice: number }[];
  payments: { method: string; status: string; amount: number }[];
  user: { fullName: string; email: string };
};

const statuses = [
  ["PENDING","Chờ xác nhận"],["CONFIRMED","Đã xác nhận"],
  ["PROCESSING","Đang xử lý"],["SHIPPED","Đang giao"],
  ["DELIVERED","Đã giao"],["CANCELLED","Đã hủy"],
];

const money = (n:number) => new Intl.NumberFormat("vi-VN").format(n) + " ₫";

export default function AdminOrders() {
  const [orders,setOrders] = useState<Order[]>([]);
  const [filter,setFilter] = useState("");
  const [message,setMessage] = useState("");
  const [loading,setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders" + (filter ? `?status=${filter}` : ""),{cache:"no-store"});
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Không tải được đơn hàng");
      setOrders(data.orders);
    } catch(e) {
      setMessage(e instanceof Error ? e.message : "Có lỗi xảy ra");
    } finally { setLoading(false); }
  }

  useEffect(()=>{void load();},[filter]);

  async function update(orderId:string,status:string) {
    const res = await fetch("/api/admin/orders",{
      method:"PATCH",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({orderId,status}),
    });
    const data=await res.json();
    setMessage(data.message || "Đã cập nhật");
    await load();
  }

  return (
    <main className="min-h-screen bg-[#f5f7f2] p-5 text-[#20352a] md:p-9">
      <div className="mx-auto max-w-6xl">
        <a href="/admin" className="mb-5 inline-flex items-center gap-2 text-sm text-[#52734d]"><ArrowLeft size={16}/> Quản trị</a>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm text-gray-500">Cỏ Mềm · Admin</p><h1 className="mt-1 text-3xl font-bold">Quản lý đơn hàng</h1></div>
          <button onClick={load} className="rounded-xl border bg-white px-4 py-2"><RefreshCw size={16} className="mr-2 inline"/> Làm mới</button>
        </header>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label className="text-sm">Lọc trạng thái:</label>
          <select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-xl border bg-white p-3">
            <option value="">Tất cả đơn hàng</option>
            {statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}
          </select>
          <span className="text-sm text-gray-500">{orders.length} đơn hàng</span>
        </div>
        {message && <p className="mb-4 rounded-xl bg-white p-3 text-sm">{message}</p>}
        {loading && <p className="mb-4 text-sm text-gray-500">Đang tải...</p>}
        <div className="space-y-4">
          {orders.map(order=>(
            <article key={order.id} className="rounded-2xl border border-[#e3e9df] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="font-bold">{order.orderCode}</h2><p className="mt-1 text-xs text-gray-500">{new Date(order.createdAt).toLocaleString("vi-VN")}</p></div>
                <span className="rounded-full bg-[#edf5e9] px-3 py-1 text-xs font-semibold">{statuses.find(x=>x[0]===order.status)?.[1] || order.status}</span>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-[#f8faf6] p-4 text-sm">
                  <p className="font-semibold">Thông tin người nhận</p>
                  <p className="mt-2">{order.recipientName} · {order.phone}</p>
                  <p className="mt-1 text-gray-500">{order.address}</p>
                  <p className="mt-2 text-gray-500">{order.user?.fullName} · {order.user?.email}</p>
                </div>
                <div className="rounded-xl bg-[#f8faf6] p-4 text-sm">
                  <p className="font-semibold">Sản phẩm</p>
                  {order.items.map((item,i)=><p key={i} className="mt-2 flex justify-between gap-3"><span>{item.productName} × {item.quantity}</span><span>{money(item.unitPrice*item.quantity)}</span></p>)}
                  <p className="mt-3 border-t pt-3 font-bold">Tổng: {money(order.total)}</p>
                  {order.payments.map((p,i)=><p key={i} className="mt-1 text-xs text-gray-500">Thanh toán: {p.method} · {p.status}</p>)}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className="text-sm font-medium">Cập nhật đơn:</label>
                <select value={order.status} onChange={e=>update(order.id,e.target.value)} className="rounded-xl border p-2 text-sm">
                  {statuses.map(([v,l])=><option key={v} value={v}>{l}</option>)}
                </select>
                <span className="text-xs text-gray-400">Đơn đã hủy không thể mở lại; cần xử lý hoàn kho trước khi hủy.</span>
              </div>
            </article>
          ))}
          {!orders.length && !loading && <div className="rounded-2xl bg-white p-12 text-center text-gray-500"><PackageCheck className="mx-auto mb-3" size={35}/>Chưa có đơn hàng.</div>}
        </div>
      </div>
    </main>
  );
}
