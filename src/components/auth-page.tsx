"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, ArrowRight, ShieldCheck, Droplets } from "lucide-react";

type AuthPageProps = {
  mode: "login" | "register";
};

export default function AuthPage({ mode }: AuthPageProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch(
        isRegister ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isRegister
              ? { fullName, phone, email, password }
              : { email, password }
          ),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        setMessage(result.message || "Không thể xử lý yêu cầu. Vui lòng thử lại.");
        return;
      }

      setSuccess(true);
      setMessage(result.message || "Thành công! Đang chuyển trang...");
      window.setTimeout(() => {
        router.push("/tai-khoan");
        router.refresh();
      }, 700);
    } catch {
      setMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f8f1] px-4 py-10 text-[#294532]">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[30px] bg-white shadow-xl md:grid-cols-2">
        <section className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden bg-[#244d36] p-10 text-white md:flex">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/5" />
          <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-white/5" />

          <Link href="/" className="relative z-10 flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
              <Leaf size={27} />
            </span>
            <span className="text-2xl font-bold">Cỏ Mềm</span>
          </Link>

          <div className="relative z-10">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
              <Droplets size={34} />
            </div>
            <p className="text-sm font-semibold tracking-[0.25em] text-[#c6d9b8]">
              HÀNH TRÌNH XANH
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight">
              Gieo một mầm xanh,
              <br />
              nuôi dưỡng tương lai.
            </h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-white/70">
              Cùng Cỏ Mềm tích lũy giọt nước, chăm sóc cây xanh và lan tỏa
              những hành động tích cực đến cộng đồng.
            </p>
          </div>

          <p className="relative z-10 text-xs text-white/50">
            © 2026 Cỏ Mềm. Sống xanh mỗi ngày.
          </p>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <Link href="/" className="mb-8 flex items-center justify-center gap-2 md:hidden">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#edf4e8] text-[#426b43]">
                <Leaf size={24} />
              </span>
              <span className="text-xl font-bold">Cỏ Mềm</span>
            </Link>

            <div className="text-center">
              <div className="mx-auto hidden h-14 w-14 items-center justify-center rounded-full bg-[#edf4e8] text-[#63884d] md:flex">
                <Leaf size={28} />
              </div>
              <p className="mt-2 text-xs font-bold tracking-[0.2em] text-[#78965e]">
                CHÀO MỪNG BẠN ĐẾN VỚI CỎ MỀM
              </p>
              <h2 className="mt-4 text-3xl font-semibold">
                {isRegister ? "Tạo tài khoản" : "Chào mừng trở lại"}
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#899487]">
                {isRegister
                  ? "Đăng ký ngay để bắt đầu hành trình xanh và nhận 10 giọt nước."
                  : "Đăng nhập để tiếp tục chăm sóc khu vườn của bạn."}
              </p>
            </div>

            <a
              href="/api/auth/google"
              className="mt-8 flex w-full items-center justify-center gap-3 rounded-full border border-[#dfe6da] py-3.5 text-sm font-semibold transition hover:bg-[#f6f8f3]"
            >
              <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5Z" transform="translate(0 5)"/>
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.4-4.5 7.1l7.3 5.7c4.3-4 6.9-9.9 6.9-17.3Z"/>
                <path fill="#FBBC05" d="M10.4 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.7l7.8-6.1Z" transform="translate(1)"/>
                <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.4l-7.3-5.7c-2 1.3-4.6 2.1-7.9 2.1-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.5 43.6 14.6 48 24 48Z" transform="translate(0 -3)"/>
              </svg>
              Tiếp tục với Google
            </a>

            <div className="my-6 flex items-center gap-3 text-[11px] text-[#a0aa9b]">
              <span className="h-px flex-1 bg-[#e8eee3]" />
              HOẶC SỬ DỤNG EMAIL
              <span className="h-px flex-1 bg-[#e8eee3]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <>
                  <label className="block text-sm font-medium">
                    Họ và tên
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nhập họ và tên"
                      className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none transition focus:border-[#789b60] focus:ring-2 focus:ring-[#789b60]/15"
                    />
                  </label>

                  <label className="block text-sm font-medium">
                    Số điện thoại <span className="text-[#9aa596]">(không bắt buộc)</span>
                    <input
                      type="tel"
                      maxLength={15}
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Nhập số điện thoại"
                      className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none focus:border-[#789b60]"
                    />
                  </label>
                </>
              )}

              <label className="block text-sm font-medium">
                Địa chỉ email
                <input
                  required
                  type="email"
                  maxLength={255}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none focus:border-[#789b60]"
                />
              </label>

              <label className="block text-sm font-medium">
                Mật khẩu
                <input
                  required
                  type="password"
                  minLength={isRegister ? 8 : 1}
                  maxLength={72}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"}
                  className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none focus:border-[#789b60]"
                />
              </label>

              {message && (
                <p className={`rounded-xl px-4 py-3 text-sm ${success ? "bg-[#edf6e9] text-[#416d3b]" : "bg-red-50 text-red-600"}`}>
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#315d3e] py-3.5 font-semibold text-white transition hover:bg-[#244d36] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Đang xử lý..."
                  : isRegister
                    ? "Đăng ký và nhận 10 giọt nước"
                    : "Đăng nhập"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#899487]">
              {isRegister ? "Bạn đã có tài khoản?" : "Bạn chưa có tài khoản?"}{" "}
              <Link
                href={isRegister ? "/dang-nhap" : "/dang-ky"}
                className="font-semibold text-[#63884d] hover:underline"
              >
                {isRegister ? "Đăng nhập" : "Đăng ký ngay"}
              </Link>
            </p>

            <p className="mt-5 flex items-center justify-center gap-1 text-[11px] text-[#9aa596]">
              <ShieldCheck size={13} />
              Thông tin tài khoản được bảo vệ
            </p>

            <Link href="/" className="mt-6 block text-center text-xs text-[#82917d] hover:text-[#315d3e]">
              ← Quay lại trang chủ
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
