"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft, Search, RefreshCw, Package, Plus, Pencil, Tags,
  X, Image as ImageIcon, Eye, EyeOff, Archive, ChevronLeft, ChevronRight
} from "lucide-react";

type Category = {
  id: string; name: string; slug: string; isActive: boolean;
  _count?: { products: number };
};
type Product = {
  id: string; name: string; slug: string; sku: string | null;
  description: string | null; price: number; compareAtPrice: number | null;
  stock: number; imageUrl: string | null; status: string;
  isFeatured: boolean; isGreenProgram: boolean; categoryId: string | null;
  category: { id: string; name: string } | null;
  createdAt: string;
};
type ProductForm = {
  name: string; slug: string; sku: string; description: string;
  price: string; compareAtPrice: string; stock: string;
  imageUrl: string; status: string; isFeatured: boolean; isGreenProgram: boolean; categoryId: string;
};
const emptyForm: ProductForm = {
  name: "", slug: "", sku: "", description: "", price: "0",
  compareAtPrice: "", stock: "0", imageUrl: "", status: "DRAFT",
  isFeatured: false, isGreenProgram: false, categoryId: "",
};
const statusNames: Record<string, string> = {
  DRAFT: "Bản nháp", ACTIVE: "Đang bán", HIDDEN: "Đã ẩn", ARCHIVED: "Lưu trữ",
};
const money = (value: number) => value.toLocaleString("vi-VN") + " ₫";

export default function ProductsAdminPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [categoryName, setCategoryName] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (q.trim()) params.set("q", q.trim());
      if (status) params.set("status", status);
      if (categoryId) params.set("categoryId", categoryId);

      const [productRes, categoryRes] = await Promise.all([
        fetch(`/api/admin/products?${params}`, { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
      ]);
      const productData = await productRes.json();
      const categoryData = await categoryRes.json();
      if (!productRes.ok || !productData.success) throw new Error(productData.message || "Không tải được sản phẩm.");
      if (!categoryRes.ok || !categoryData.success) throw new Error(categoryData.message || "Không tải được danh mục.");

      setProducts(productData.products);
      setCategories(categoryData.categories);
      setTotal(productData.pagination.total);
      setTotalPages(Math.max(1, productData.pagination.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  }, [page, q, status, categoryId]);

  useEffect(() => { void load(); }, [load]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setShowProductForm(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name, slug: product.slug, sku: product.sku || "",
      description: product.description || "", price: String(product.price),
      compareAtPrice: product.compareAtPrice == null ? "" : String(product.compareAtPrice),
      stock: String(product.stock), imageUrl: product.imageUrl || "",
      status: product.status, isFeatured: product.isFeatured,
      categoryId: product.categoryId || "",
      isGreenProgram: product.isGreenProgram,
    });
    setShowProductForm(true);
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    const payload = {
      name: form.name, slug: form.slug || undefined, sku: form.sku || null,
      description: form.description || null, price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      stock: Number(form.stock), imageUrl: form.imageUrl || null,
      status: form.status, isFeatured: form.isFeatured,
      categoryId: form.categoryId || null,
      isGreenProgram: form.isGreenProgram,
    };
    try {
      const response = await fetch("/api/admin/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing
          ? { productId: editing.id, data: payload }
          : payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể lưu sản phẩm.");
      setMessage(result.message);
      setShowProductForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu sản phẩm.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(product: Product, nextStatus: string) {
    if (!window.confirm(`Chuyển "${product.name}" sang trạng thái "${statusNames[nextStatus]}"?`)) return;
    setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/products", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, data: { status: nextStatus } }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Cập nhật thất bại.");
      setMessage(result.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cập nhật thất bại.");
    }
  }

  async function createCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: categoryName }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể tạo danh mục.");
      setCategoryName(""); setShowCategoryForm(false);
      setMessage(result.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo danh mục.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category: Category) {
    const response = await fetch("/api/admin/categories", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId: category.id, data: { isActive: !category.isActive } }),
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      setError(result.message || "Không thể cập nhật danh mục.");
      return;
    }
    setMessage(result.message);
    await load();
  }

  return (
    <main className="min-h-screen bg-[#f5f7f2] p-4 text-[#20352a] md:p-8">
      <div className="mx-auto max-w-7xl">
        <a href="/admin" className="mb-6 inline-flex items-center gap-2 text-sm text-[#47734b] hover:underline">
          <ArrowLeft size={17} /> Quay lại Admin
        </a>

        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">Quản trị hệ thống Cỏ Mềm</p>
            <h1 className="mt-1 flex items-center gap-3 text-2xl font-bold md:text-3xl">
              <Package className="text-[#47734b]" /> Quản lý sản phẩm
            </h1>
            <p className="mt-2 text-sm text-gray-500">Quản lý danh mục, thông tin, giá bán và tồn kho.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setShowCategoryForm(true)} className="flex items-center gap-2 rounded-xl border border-[#dce5d8] bg-white px-4 py-2.5 text-sm font-medium hover:bg-gray-50">
              <Tags size={16} /> Danh mục
            </button>
            <button onClick={() => void load()} disabled={loading} className="flex items-center gap-2 rounded-xl border border-[#dce5d8] bg-white px-4 py-2.5 text-sm hover:bg-gray-50">
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Làm mới
            </button>
            <button onClick={openCreate} className="flex items-center gap-2 rounded-xl bg-[#315d3d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#264b31]">
              <Plus size={17} /> Thêm sản phẩm
            </button>
          </div>
        </header>

        {message && <p className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</p>}
        {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <section className="mb-5 grid gap-3 rounded-2xl border border-[#e3e9df] bg-white p-4 md:grid-cols-[1fr_180px_200px_auto]">
          <label className="flex items-center gap-2 rounded-xl border border-gray-200 px-3">
            <Search size={17} className="text-gray-400" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Tìm tên, SKU hoặc slug..." className="w-full py-2.5 text-sm outline-none" />
          </label>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm">
            <option value="">Tất cả trạng thái</option>
            {Object.entries(statusNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }} className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm">
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <button onClick={() => { setQ(""); setStatus(""); setCategoryId(""); setPage(1); }} className="rounded-xl bg-[#edf5e9] px-4 py-2 text-sm font-medium text-[#315d3d]">Xóa lọc</button>
        </section>

        <section className="mb-5 rounded-2xl border border-[#e3e9df] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-semibold"><Tags size={18} className="text-[#47734b]" /> Danh mục sản phẩm</h2>
            <span className="text-xs text-gray-500">{categories.length} danh mục</span>
          </div>
          {categories.length === 0 ? <p className="text-sm text-gray-500">Chưa có danh mục. Hãy tạo danh mục đầu tiên.</p> : (
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <div key={category.id} className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm">
                  <span>{category.name} <span className="text-xs text-gray-400">({category._count?.products ?? 0})</span></span>
                  <button onClick={() => void toggleCategory(category)} title={category.isActive ? "Tắt danh mục" : "Bật danh mục"} className={`text-xs ${category.isActive ? "text-green-700" : "text-gray-400"}`}>
                    {category.isActive ? "Đang bật" : "Đang tắt"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e3e9df] bg-white">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="font-semibold">Danh sách sản phẩm</h2>
            <span className="text-sm text-gray-500">{total} sản phẩm</span>
          </div>
          {loading ? <p className="p-10 text-center text-sm text-gray-500">Đang tải dữ liệu...</p> :
           products.length === 0 ? (
            <div className="p-12 text-center">
              <Package size={38} className="mx-auto text-gray-300" />
              <p className="mt-3 font-semibold">Chưa có sản phẩm</p>
              <p className="mt-1 text-sm text-gray-500">Thêm sản phẩm thật của cửa hàng để bắt đầu quản lý.</p>
              <button onClick={openCreate} className="mt-4 rounded-xl bg-[#315d3d] px-4 py-2.5 text-sm font-medium text-white"><Plus size={16} className="mr-1 inline" /> Thêm sản phẩm</button>
            </div>
           ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-[#f8faf6] text-xs uppercase text-gray-500">
                  <tr><th className="px-5 py-3">Sản phẩm</th><th className="px-4 py-3">Danh mục</th><th className="px-4 py-3">Giá bán</th><th className="px-4 py-3">Tồn kho</th><th className="px-4 py-3">Chương trình xanh</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3">Thao tác</th></tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-t border-gray-100">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f1f5ee]">
                            {product.imageUrl ? <img src={product.imageUrl} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={20} className="text-gray-400" />}
                          </div>
                          <div><p className="font-semibold">{product.name}</p><p className="mt-1 text-xs text-gray-400">{product.sku || product.slug}</p></div>
                        </div>
                      </td>
                      <td className="px-4 py-4">{product.category?.name || "Chưa phân loại"}</td>
                      <td className="px-4 py-4 font-semibold tabular-nums">{money(product.price)}</td>
                      <td className="px-4 py-4 tabular-nums">{product.stock}</td>
                      <td className="px-4 py-4">{product.isGreenProgram ? <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">🌱 Tham gia</span> : <span className="text-xs text-gray-400">Không tham gia</span>}</td>
                      <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs ${product.status === "ACTIVE" ? "bg-green-50 text-green-700" : product.status === "HIDDEN" ? "bg-gray-100 text-gray-600" : "bg-amber-50 text-amber-700"}`}>{statusNames[product.status] || product.status}</span></td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEdit(product)} title="Chỉnh sửa" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50"><Pencil size={15} /></button>
                          {product.status === "ACTIVE" ?
                            <button onClick={() => void changeStatus(product, "HIDDEN")} title="Ẩn sản phẩm" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50"><EyeOff size={15} /></button> :
                            <button onClick={() => void changeStatus(product, "ACTIVE")} title="Đưa lên bán" className="rounded-lg border border-gray-200 p-2 hover:bg-gray-50"><Eye size={15} /></button>}
                          {product.status !== "ARCHIVED" && <button onClick={() => void changeStatus(product, "ARCHIVED")} title="Lưu trữ" className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50"><Archive size={15} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
           )}
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
            <span className="text-xs text-gray-500">Trang {page} / {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-gray-200 p-2 disabled:opacity-30"><ChevronLeft size={17} /></button>
              <button disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-gray-200 p-2 disabled:opacity-30"><ChevronRight size={17} /></button>
            </div>
          </div>
        </section>
      </div>

      {showProductForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 md:items-center">
          <form onSubmit={saveProduct} className="my-6 w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl md:p-7">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">{editing ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}</h2>
              <button type="button" onClick={() => setShowProductForm(false)} className="rounded-lg p-2 hover:bg-gray-100"><X size={20} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">Tên sản phẩm *
                <input required minLength={2} maxLength={200} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="text-sm font-medium">Slug
                <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="Tự tạo từ tên nếu để trống" className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="text-sm font-medium">SKU
                <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="text-sm font-medium">Giá bán (VNĐ) *
                <input required type="number" min="0" step="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="text-sm font-medium">Giá niêm yết (VNĐ)
                <input type="number" min="0" step="1" value={form.compareAtPrice} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="text-sm font-medium">Số lượng tồn kho *
                <input required type="number" min="0" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="text-sm font-medium">Danh mục
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal">
                  <option value="">Chưa phân loại</option>
                  {categories.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">Trạng thái
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal">
                  {Object.entries(statusNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium sm:col-span-2">Đường dẫn ảnh
                <input type="url" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">Mô tả
                <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="h-4 w-4 accent-[#315d3d]" />
                Đánh dấu sản phẩm nổi bật
              </label>
              <label className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm sm:col-span-2">
                <input type="checkbox" checked={form.isGreenProgram} onChange={(e) => setForm({ ...form, isGreenProgram: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[#315d3d]" />
                <span><strong className="text-emerald-800">Tham gia chương trình xanh</strong><span className="mt-1 block text-xs text-emerald-700">Sản phẩm được đánh dấu sẽ đủ điều kiện xét thưởng 30 giọt khi đơn hàng được thanh toán thành công.</span></span>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setShowProductForm(false)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm">Hủy</button>
              <button disabled={saving} className="rounded-xl bg-[#315d3d] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Đang lưu..." : "Lưu sản phẩm"}</button>
            </div>
          </form>
        </div>
      )}

      {showCategoryForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={createCategory} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">Tạo danh mục</h2>
              <button type="button" onClick={() => setShowCategoryForm(false)} className="rounded-lg p-2 hover:bg-gray-100"><X size={19} /></button>
            </div>
            <label className="text-sm font-medium">Tên danh mục *
              <input required minLength={2} maxLength={100} autoFocus value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Nhập tên danh mục" className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2.5 font-normal" />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowCategoryForm(false)} className="rounded-xl border border-gray-200 px-4 py-2 text-sm">Hủy</button>
              <button disabled={saving} className="rounded-xl bg-[#315d3d] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Đang lưu..." : "Tạo danh mục"}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
