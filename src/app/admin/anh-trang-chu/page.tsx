"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Save, Trash2, ExternalLink, Loader2 } from "lucide-react";

export default function AdminHomepageImagePage() {
  const [imageUrl, setImageUrl] = useState("");
  const [savedUrl, setSavedUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/site-settings/homepage-image", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || "Không tải được dữ liệu.");
        setImageUrl(data.imageUrl || "");
        setSavedUrl(data.imageUrl || "");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Có lỗi xảy ra."))
      .finally(() => setLoading(false));
  }, []);

  async function saveImage() {
    setMessage("");
    setError("");

    if (!imageUrl.trim()) {
      setError("Vui lòng nhập đường dẫn ảnh.");
      return;
    }

    try {
      new URL(imageUrl.trim());
    } catch {
      setError("Đường dẫn ảnh không hợp lệ. Hãy nhập URL đầy đủ, ví dụ https://...");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/homepage-image", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: imageUrl.trim() }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Không thể lưu ảnh.");
      setImageUrl(data.imageUrl || "");
      setSavedUrl(data.imageUrl || "");
      setMessage("Đã lưu ảnh trang chủ thành công.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteImage() {
    if (!window.confirm("Bạn có chắc muốn xóa ảnh trang chủ?")) return;
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/admin/homepage-image", { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Không thể xóa ảnh.");
      setImageUrl("");
      setSavedUrl("");
      setMessage("Đã xóa ảnh. Trang chủ sẽ hiển thị hình minh họa mặc định.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <section className="mb-6 rounded-3xl bg-gradient-to-r from-[#173b2b] to-[#39734a] p-7 text-white">
        <div className="flex items-center gap-3">
          <span className="rounded-2xl bg-white/15 p-3"><ImageIcon size={27} /></span>
          <div>
            <h1 className="text-2xl font-bold">Ảnh trang chủ</h1>
            <p className="mt-1 text-sm text-white/75">Quản lý hình tròn bên cạnh khẩu hiệu Cỏ Mềm.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e5ebe1] bg-white p-6 shadow-sm">
        <h2 className="font-bold text-[#203b2b]">Đường dẫn hình ảnh</h2>
        <p className="mt-1 text-sm leading-6 text-gray-500">
          Dán URL ảnh công khai bắt đầu bằng https://. Nên dùng ảnh vuông hoặc ảnh có chủ thể ở giữa.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-gray-500"><Loader2 className="animate-spin" size={18} /> Đang tải...</div>
        ) : (
          <>
            <label className="mt-5 block text-sm font-medium">URL hình ảnh</label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/hinh-anh.jpg"
              className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#719451] focus:ring-2 focus:ring-[#719451]/15"
            />

            <div className="mt-6">
              <p className="mb-3 text-sm font-semibold">Xem trước khung hình tròn</p>
              <div className="flex min-h-64 items-center justify-center rounded-2xl bg-[#f3f6ef] p-6">
                {imageUrl.trim() ? (
                  <div className="h-56 w-56 overflow-hidden rounded-full border-4 border-white bg-white shadow-lg">
                    <img
                      src={imageUrl}
                      alt="Xem trước ảnh trang chủ"
                      className="h-full w-full object-cover"
                      onError={() => setError("Không thể tải ảnh từ URL này. Hãy kiểm tra lại đường dẫn công khai.")}
                    />
                  </div>
                ) : (
                  <div className="flex h-56 w-56 items-center justify-center rounded-full border-2 border-dashed border-[#b8c9ad] text-center text-sm text-gray-400">
                    Chưa có ảnh xem trước
                  </div>
                )}
              </div>
            </div>

            {message && <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-700">{message}</p>}
            {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={saveImage}
                disabled={saving || !imageUrl.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#315d3e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#244d36] disabled:opacity-50"
              >
                {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
                Lưu ảnh
              </button>
              <button
                onClick={deleteImage}
                disabled={saving || !savedUrl}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={17} /> Xóa ảnh
              </button>
              {imageUrl.trim() && (
                <a href={imageUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50">
                  <ExternalLink size={17} /> Mở ảnh
                </a>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
