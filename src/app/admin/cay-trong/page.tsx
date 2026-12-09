"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, RefreshCw, Pencil, Trash2, Leaf, X } from "lucide-react";

type Species = {
  id: string; name: string; region: string; description: string | null;
  imageUrl: string; isActive: boolean; sortOrder: number;
};
type FormState = {
  name: string; region: string; description: string;
  imageUrl: string; isActive: boolean; sortOrder: string;
};
const empty: FormState = {
  name: "", region: "NORTH", description: "", imageUrl: "",
  isActive: true, sortOrder: "0",
};
const regionNames: Record<string, string> = {
  NORTH: "Miền Bắc", CENTRAL: "Miền Trung", SOUTH: "Miền Nam",
};

export default function TreeSpeciesAdminPage() {
  const [items, setItems] = useState<Species[]>([]);
  const [form, setForm] = useState<FormState>(empty);
  const [editing, setEditing] = useState<Species | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/tree-species", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không tải được danh mục.");
      setItems(result.species);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function openCreate() {
    setEditing(null); setForm(empty); setShowForm(true);
  }
  function openEdit(item: Species) {
    setEditing(item);
    setForm({
      name: item.name, region: item.region, description: item.description || "",
      imageUrl: item.imageUrl, isActive: item.isActive, sortOrder: String(item.sortOrder),
    });
    setShowForm(true);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const payload = {
        name: form.name, region: form.region, description: form.description || null,
        imageUrl: form.imageUrl, isActive: form.isActive,
        sortOrder: Number(form.sortOrder),
      };
      const response = await fetch("/api/admin/tree-species", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, data: payload } : payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể lưu loại cây.");
      setMessage(result.message); setShowForm(false); await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu loại cây.");
    } finally { setSaving(false); }
  }

  async function remove(item: Species) {
    if (!window.confirm(`Bạn có chắc muốn xóa loại cây "${item.name}"?`)) return;
    setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/tree-species", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể xóa.");
      setMessage(result.message); await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa loại cây.");
    }
  }

  async function toggle(item: Species) {
    try {
      const response = await fetch("/api/admin/tree-species", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, data: { isActive: !item.isActive } }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể cập nhật.");
      setMessage(result.message); await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật.");
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7f2] p-4 text-[#20352a] md:p-8">
      <div className="mx-auto max-w-7xl">
        <Link href="/admin" className="mb-6 inline-flex items-center gap-2 text-sm text-[#47734b] hover:underline"><ArrowLeft size={17} /> Quay lại Admin</Link>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">Quản trị hệ thống Cỏ Mềm</p>
            <h1 className="mt-1 flex items-center gap-3 text-2xl font-bold md:text-3xl"><Leaf className="text-[#47734b]" /> Danh mục cây trồng</h1>
            <p className="mt-2 text-sm text-gray-500">Thêm tên cây, hình ảnh và khu vực để hiển thị ở trang trồng cây.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void load()} className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm"><RefreshCw size={16} /> Làm mới</button>
            <button onClick={openCreate} className="flex items-center gap-2 rounded-xl bg-[#315d3d] px-4 py-2.5 text-sm font-semibold text-white"><Plus size={17} /> Thêm loại cây</button>
          </div>
        </header>

        {message && <p className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}
        {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {showForm && (
          <form onSubmit={save} className="mb-7 rounded-2xl border border-[#e3e9df] bg-white p-5 md:p-7">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">{editing ? "Chỉnh sửa loại cây" : "Thêm loại cây mới"}</h2>
              <button type="button" onClick={() => setShowForm(false)}><X /></button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium">Tên cây *
                <input required minLength={2} maxLength={120} value={form.name} onChange={e => setForm({...form, name:e.target.value})} className="mt-2 w-full rounded-xl border p-3" placeholder="Ví dụ: Phi lao" />
              </label>
              <label className="text-sm font-medium">Khu vực *
                <select value={form.region} onChange={e => setForm({...form, region:e.target.value})} className="mt-2 w-full rounded-xl border p-3">
                  <option value="NORTH">Miền Bắc</option><option value="CENTRAL">Miền Trung</option><option value="SOUTH">Miền Nam</option>
                </select>
              </label>
              <label className="text-sm font-medium md:col-span-2">Đường dẫn ảnh *
                <input required type="url" value={form.imageUrl} onChange={e => setForm({...form, imageUrl:e.target.value})} className="mt-2 w-full rounded-xl border p-3" placeholder="https://example.com/hinh-anh-cay.jpg" />
              </label>
              {form.imageUrl && <div className="md:col-span-2"><p className="mb-2 text-xs text-gray-500">Xem trước ảnh</p><img src={form.imageUrl} alt="Xem trước" className="h-44 w-64 rounded-xl object-cover" /></div>}
              <label className="text-sm font-medium md:col-span-2">Mô tả
                <textarea rows={3} value={form.description} onChange={e => setForm({...form, description:e.target.value})} className="mt-2 w-full rounded-xl border p-3" placeholder="Mô tả về cây và đặc điểm phù hợp..." />
              </label>
              <label className="text-sm font-medium">Thứ tự hiển thị
                <input type="number" min="0" value={form.sortOrder} onChange={e => setForm({...form, sortOrder:e.target.value})} className="mt-2 w-full rounded-xl border p-3" />
              </label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive:e.target.checked})} /> Hiển thị cho người dùng</label>
            </div>
            <div className="mt-5 flex gap-2">
              <button disabled={saving} className="rounded-xl bg-[#315d3d] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Đang lưu..." : "Lưu loại cây"}</button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border px-5 py-3 text-sm">Hủy</button>
            </div>
          </form>
        )}

        <section className="overflow-hidden rounded-2xl border border-[#e3e9df] bg-white">
          <div className="border-b px-5 py-4 font-semibold">Danh sách loại cây ({items.length})</div>
          {loading ? <p className="p-10 text-center text-sm text-gray-500">Đang tải...</p> : items.length === 0 ? <p className="p-10 text-center text-sm text-gray-500">Chưa có loại cây. Hãy thêm loại cây đầu tiên.</p> : (
            <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(item => (
                <article key={item.id} className="overflow-hidden rounded-2xl border border-gray-100">
                  <img src={item.imageUrl} alt={item.name} className="h-44 w-full bg-gray-100 object-cover" />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div><h3 className="font-bold">{item.name}</h3><p className="mt-1 text-xs text-gray-500">{regionNames[item.region]}</p></div>
                      <span className={`rounded-full px-2 py-1 text-xs ${item.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>{item.isActive ? "Đang hiển thị" : "Đã ẩn"}</span>
                    </div>
                    {item.description && <p className="mt-2 line-clamp-2 text-sm text-gray-500">{item.description}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => openEdit(item)} className="flex items-center gap-1 rounded-lg border px-3 py-2 text-xs"><Pencil size={14} /> Sửa</button>
                      <button onClick={() => void toggle(item)} className="rounded-lg border px-3 py-2 text-xs">{item.isActive ? "Ẩn" : "Hiện"}</button>
                      <button onClick={() => void remove(item)} className="flex items-center gap-1 rounded-lg border border-red-100 px-3 py-2 text-xs text-red-600"><Trash2 size={14} /> Xóa</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
