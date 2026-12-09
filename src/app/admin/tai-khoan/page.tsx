"use client";

import { useState } from "react";
import { KeyRound, ShieldCheck, Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";

export default function AdminAccountPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setSuccess(false);

    if (newPassword.length < 8) {
      setMessage("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Không thể đổi mật khẩu.");
      }

      setSuccess(true);
      setMessage(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass = "w-full rounded-xl border border-[#dce5d8] bg-white px-4 py-3 pr-12 text-sm outline-none transition focus:border-[#39734a] focus:ring-2 focus:ring-[#39734a]/10";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-7">
        <p className="text-xs font-bold tracking-[.18em] text-emerald-700">HỆ THỐNG QUẢN TRỊ</p>
        <h1 className="mt-2 text-2xl font-bold text-[#203b2b]">Tài khoản Admin</h1>
        <p className="mt-2 text-sm text-gray-500">Quản lý bảo mật và thay đổi mật khẩu đăng nhập.</p>
      </div>

      <section className="mb-6 flex items-start gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
        <span className="rounded-xl bg-white p-3 text-emerald-700"><ShieldCheck size={24} /></span>
        <div>
          <h2 className="font-bold text-[#244b32]">Bảo mật tài khoản</h2>
          <p className="mt-1 text-sm leading-6 text-emerald-900/70">
            Chỉ tài khoản quản trị đang đăng nhập mới có thể đổi mật khẩu của chính mình.
            Mật khẩu được mã hóa trước khi lưu vào hệ thống.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e5ebe1] bg-white p-5 shadow-sm md:p-7">
        <div className="mb-6 flex items-center gap-3">
          <span className="rounded-xl bg-[#edf5e9] p-3 text-[#39734a]"><KeyRound size={22} /></span>
          <div>
            <h2 className="font-bold text-[#203b2b]">Đổi mật khẩu</h2>
            <p className="text-xs text-gray-500">Vui lòng xác nhận mật khẩu hiện tại.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {[
            { label: "Mật khẩu hiện tại", value: currentPassword, set: setCurrentPassword, placeholder: "Nhập mật khẩu đang sử dụng" },
            { label: "Mật khẩu mới", value: newPassword, set: setNewPassword, placeholder: "Ít nhất 8 ký tự" },
            { label: "Xác nhận mật khẩu mới", value: confirmPassword, set: setConfirmPassword, placeholder: "Nhập lại mật khẩu mới" },
          ].map((field, index) => (
            <div key={field.label}>
              <label className="mb-2 block text-sm font-semibold text-gray-700">{field.label}</label>
              <div className="relative">
                <input
                  required
                  minLength={index === 0 ? 1 : 8}
                  maxLength={72}
                  type={show ? "text" : "password"}
                  autoComplete={index === 0 ? "current-password" : "new-password"}
                  value={field.value}
                  onChange={e => field.set(e.target.value)}
                  placeholder={field.placeholder}
                  className={inputClass}
                />
                <button
                  type="button"
                  aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-700"
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          ))}

          {message && (
            <div className={`flex items-start gap-2 rounded-xl p-3 text-sm ${success ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
              {success && <CheckCircle2 size={18} className="shrink-0" />}
              <span>{message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#245338] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#173b2b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <><Loader2 size={18} className="animate-spin" /> Đang cập nhật...</> : <><KeyRound size={18} /> Cập nhật mật khẩu</>}
          </button>
        </form>
      </section>
    </div>
  );
}
