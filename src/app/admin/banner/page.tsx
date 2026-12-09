"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Pencil, Power, RefreshCw, ArrowLeft } from "lucide-react";

type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  buttonText: string | null;
  buttonUrl: string | null;
  isActive: boolean;
  sortOrder: number;
};

const emptyForm = {
  title: "",
  subtitle: "",
  imageUrl: "",
  buttonText: "Khám phá ngay",
  buttonUrl: "#products",
  isActive: true,
  sortOrder: 0,
};

export default function AdminBanners() {
  const [items, setItems] = useState<Banner[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/banners", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Không tải được banner");
      setItems(data.banners);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    const res = await fetch("/api/admin/banners", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { id: editing, data: form } : form),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setMessage(data.message || "Không thể lưu banner");
      return;
    }
    setMessage(data.message);
    setForm(emptyForm);
    setEditing("");
    await load();
  }

  function edit(item: Banner) {
    setEditing(item.id);
    setForm({
      title: item.title,
      subtitle: item.subtitle || "",
      imageUrl: item.imageUrl,
      buttonText: item.buttonText || "",
      buttonUrl: item.buttonUrl || "",
      isActive: item.isActive,
      sortOrder: item.sortOrder,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggle(item: Banner) {
    const res = await fetch("/api/admin/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, data: { isActive: !item.isActive } }),
    });
    const data = await res.json();
    setMessage(data.message || "Đã cập nhật");
    await load();
  }

  return (
    <main className="min-h-screen bg-[#f5f7f2] p-5 text-[#20352a] md:p-9">
      <div className="mx-auto max-w-6xl">
        <a href="/admin" className="mb-5 inline-flex items-center gap-2 text-sm text-[#52734d]"><ArrowLeft size={16}/> Quản trị</a>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm text-gray-500">Cỏ Mềm · Admin</p><h1 className="mt-1 text-3xl font-bold">Quản lý banner</h1></div>
          <button onClick={load} className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2"><RefreshCw size={16}/> Làm mới</button>
        </header>

        <form onSubmit={save} className="mb-8 grid gap-4 rounded-3xl border border-[#e3e9df] bg-white p-6 md:grid-cols-2">
          <h2 className="text-lg font-bold md:col-span-2">{editing ? "Chỉnh sửa banner" : "Tạo banner mới"}</h2>
          <label className="text-sm font-medium">Tiêu đề
            <input required minLength={2} value={form.title} onChange={e => setForm({...form,title:e.target.value})} className="mt-2 w-full rounded-xl border p-3 font-normal"/>
          </label>
          <label className="text-sm font-medium">Thứ tự hiển thị
            <input type="number" min="0" value={form.sortOrder} onChange={e => setForm({...form,sortOrder:Number(e.target.value)})} className="mt-2 w-full rounded-xl border p-3 font-normal"/>
          </label>
          <label className="text-sm font-medium md:col-span-2">Mô tả
            <textarea value={form.subtitle} onChange={e => setForm({...form,subtitle:e.target.value})} className="mt-2 w-full rounded-xl border p-3 font-normal" rows={2}/>
          </label>
          <label className="text-sm font-medium md:col-span-2">Đường dẫn ảnh (URL)
            <input required type="url" value={form.imageUrl} onChange={e => setForm({...form,imageUrl:e.target.value})} placeholder="https://..." className="mt-2 w-full rounded-xl border p-3 font-normal"/>
          </label>
          {form.imageUrl && <div className="md:col-span-2"><img src={form.imageUrl} alt="Xem trước banner" className="max-h-52 w-full rounded-xl object-cover"/></div>}
          <label className="text-sm font-medium">Nội dung nút
            <input value={form.buttonText} onChange={e => setForm({...form,buttonText:e.target.value})} className="mt-2 w-full rounded-xl border p-3 font-normal"/>
          </label>
          <label className="text-sm font-medium">Liên kết nút
            <input value={form.buttonUrl} onChange={e => setForm({...form,buttonUrl:e.target.value})} className="mt-2 w-full rounded-xl border p-3 font-normal"/>
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={form.isActive} onChange={e => setForm({...form,isActive:e.target.checked})}/> Hiển thị banner trên trang chủ</label>
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button disabled={loading} className="rounded-xl bg-[#315d3e] px-6 py-3 font-semibold text-white"><ImagePlus size={17} className="mr-2 inline"/> {editing ? "Lưu thay đổi" : "Tạo banner"}</button>
            {editing && <button type="button" onClick={() => {setEditing("");setForm(emptyForm);}} className="rounded-xl border px-5 py-3">Hủy sửa</button>}
          </div>
        </form>

        {message && <p className="mb-5 rounded-xl bg-white p-4 text-sm">{message}</p>}
        <section className="space-y-4">
          {items.map(item => (
            <article key={item.id} className="flex flex-col gap-4 rounded-2xl border bg-white p-4 sm:flex-row">
              <img src={item.imageUrl} alt="" className="h-36 w-full rounded-xl object-cover sm:w-56"/>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{item.title}</h3><span className={`rounded-full px-3 py-1 text-xs ${item.isActive ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>{item.isActive ? "Đang hiển thị" : "Đã ẩn"}</span></div>
                <p className="mt-2 text-sm text-gray-500">{item.subtitle}</p>
                <p className="mt-2 text-xs text-gray-400">Thứ tự: {item.sortOrder}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => edit(item)} className="rounded-lg border px-3 py-2 text-sm"><Pencil size={14} className="mr-1 inline"/> Sửa</button>
                  <button onClick={() => toggle(item)} className="rounded-lg border px-3 py-2 text-sm"><Power size={14} className="mr-1 inline"/> {item.isActive ? "Ẩn" : "Hiện"}</button>
                </div>
              </div>
            </article>
          ))}
          {!items.length && !loading && <p className="rounded-xl bg-white p-8 text-center text-gray-500">Chưa có banner nào.</p>}
        </section>
      </div>
    </main>
  );
}
