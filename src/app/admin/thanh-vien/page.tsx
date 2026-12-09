"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Search, RefreshCw, Users, ChevronLeft, ChevronRight, Droplets, Plus, Minus, X, Wallet } from "lucide-react";

type Member = {
  id: string;
  userCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  waterBalance: number;
  createdAt: string;
};

type Result = {
  members: Member[];
  pagination: { page: number; total: number; totalPages: number };
};

const roleNames: Record<string, string> = {
  SUPER_ADMIN: "Super Admin", ADMIN: "Admin", MANAGER: "Quản lý",
  STAFF: "Nhân viên", USER: "Thành viên",
};
const statusNames: Record<string, string> = {
  ACTIVE: "Hoạt động", INACTIVE: "Ngừng hoạt động", BANNED: "Đã khóa",
};

export default function MembersPage() {
  const [data, setData] = useState<Result | null>(null);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actorRole, setActorRole] = useState("");
  const [walletMember, setWalletMember] = useState<Member | null>(null);
  const [walletAmount, setWalletAmount] = useState("10");
  const [walletReason, setWalletReason] = useState("");
  const [walletMode, setWalletMode] = useState<"add" | "deduct">("add");
  const [walletSaving, setWalletSaving] = useState(false);


  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (q.trim()) params.set("q", q.trim());
      if (role) params.set("role", role);
      if (status) params.set("status", status);

      const [membersResponse, meResponse] = await Promise.all([
        fetch(`/api/admin/members?${params}`, { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
      ]);
      const result = await membersResponse.json();
      if (!membersResponse.ok || !result.success) throw new Error(result.message || "Không thể tải thành viên.");
      setData(result);
      if (meResponse.ok) {
        const me = await meResponse.json();
        setActorRole(me.user?.role || "");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  }, [page, q, role, status]);

  useEffect(() => { void load(); }, [load]);

  async function updateMember(member: Member, action: "status" | "role", value: string) {
    const label = action === "status" ? "trạng thái" : "vai trò";
    if (!window.confirm(`Bạn có chắc muốn thay đổi ${label} của ${member.fullName}?`)) return;

    setMessage("");
    try {
      const response = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: member.id, action, value }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Cập nhật thất bại.");
      setMessage(result.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cập nhật thất bại.");
    }
  }


  async function adjustWallet() {
    if (!walletMember) return;

    const value = Number(walletAmount);
    if (!Number.isSafeInteger(value) || value < 1 || value > 100000) {
      setError("Số giọt nước phải từ 1 đến 100.000.");
      return;
    }
    if (!walletReason.trim()) {
      setError("Vui lòng nhập lý do điều chỉnh.");
      return;
    }

    const amount = walletMode === "add" ? value : -value;
    const action = walletMode === "add" ? "Cộng" : "Trừ";

    if (!window.confirm(`${action} ${value.toLocaleString("vi-VN")} giọt nước cho ${walletMember.fullName}?`)) return;

    setWalletSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/wallet-adjustment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: walletMember.id,
          amount,
          reason: walletReason.trim(),
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Điều chỉnh ví thất bại.");
      }

      setMessage(result.message);
      setWalletMember(null);
      setWalletReason("");
      setWalletAmount("10");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Điều chỉnh ví thất bại.");
    } finally {
      setWalletSaving(false);
    }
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
              <Users className="text-[#47734b]" /> Quản lý thành viên
            </h1>
            <p className="mt-2 text-sm text-gray-500">Tìm kiếm, phân quyền và quản lý trạng thái tài khoản.</p>
          </div>
          <button onClick={() => void load()} disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#dce5d8] bg-white px-4 py-2.5 text-sm hover:bg-gray-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Làm mới
          </button>
        </header>

        {message && <p className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</p>}
        {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <section className="mb-5 grid gap-3 rounded-2xl border border-[#e3e9df] bg-white p-4 md:grid-cols-[1fr_190px_190px_auto]">
          <label className="flex items-center gap-2 rounded-xl border border-gray-200 px-3">
            <Search size={17} className="text-gray-400" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
              placeholder="Tên, email hoặc mã thành viên..." className="w-full py-2.5 text-sm outline-none" />
          </label>
          <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm">
            <option value="">Tất cả vai trò</option>
            {Object.entries(roleNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm">
            <option value="">Tất cả trạng thái</option>
            {Object.entries(statusNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button onClick={() => { setQ(""); setRole(""); setStatus(""); setPage(1); }}
            className="rounded-xl bg-[#edf5e9] px-4 py-2 text-sm font-medium text-[#315d3d]">Xóa lọc</button>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e3e9df] bg-white">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="font-semibold">Danh sách tài khoản</h2>
            <span className="text-sm text-gray-500">{data?.pagination.total ?? 0} thành viên</span>
          </div>
          {loading ? <p className="p-8 text-center text-sm text-gray-500">Đang tải dữ liệu...</p> :
           !data?.members.length ? <p className="p-8 text-center text-sm text-gray-500">Không tìm thấy thành viên.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-[#f8faf6] text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-5 py-3">Thành viên</th>
                    <th className="px-4 py-3">Mã thành viên</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Giọt nước</th>
                    <th className="px-4 py-3">Ngày tham gia</th>
                    <th className="px-4 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {data.members.map((member) => (
                    <tr key={member.id} className="border-t border-gray-100">
                      <td className="px-5 py-4">
                        <p className="font-semibold">{member.fullName}</p>
                        <p className="mt-1 text-xs text-gray-500">{member.email}</p>
                        {member.phone && <p className="mt-1 text-xs text-gray-400">{member.phone}</p>}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs">{member.userCode}</td>
                      <td className="px-4 py-4">{roleNames[member.role] || member.role}</td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs ${member.status === "ACTIVE" ? "bg-green-50 text-green-700" : member.status === "BANNED" ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-600"}`}>
                          {statusNames[member.status] || member.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2 font-semibold tabular-nums">
                          {member.waterBalance.toLocaleString("vi-VN")}
                          <Droplets size={15} className="text-sky-500" />
                        </div>
                        <button
                          onClick={() => {
                            setWalletMember(member);
                            setWalletMode("add");
                            setWalletAmount("10");
                            setWalletReason("");
                          }}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          <Wallet size={13} /> Điều chỉnh ví
                        </button>
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-500">{new Date(member.createdAt).toLocaleDateString("vi-VN")}</td>
                      <td className="px-4 py-4">
                        {member.role === "SUPER_ADMIN" ? <span className="text-xs text-gray-400">Tài khoản cấp cao</span> : (
                          <div className="flex flex-col gap-2">
                            <select aria-label="Thay đổi trạng thái" value={member.status}
                              onChange={(e) => void updateMember(member, "status", e.target.value)}
                              className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs">
                              <option value="ACTIVE">Hoạt động</option>
                              <option value="INACTIVE">Ngừng hoạt động</option>
                              <option value="BANNED">Khóa</option>
                            </select>
                            {actorRole === "SUPER_ADMIN" && (
                              <select aria-label="Thay đổi vai trò" value={member.role}
                                onChange={(e) => void updateMember(member, "role", e.target.value)}
                                className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs">
                                {Object.entries(roleNames).filter(([value]) => value !== "SUPER_ADMIN").map(([value, label]) =>
                                  <option key={value} value={value}>{label}</option>)}
                              </select>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
            <span className="text-xs text-gray-500">Trang {data?.pagination.page ?? page} / {Math.max(1, data?.pagination.totalPages ?? 1)}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-gray-200 p-2 disabled:opacity-30"><ChevronLeft size={17} /></button>
              <button disabled={!data || page >= data.pagination.totalPages || loading} onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-gray-200 p-2 disabled:opacity-30"><ChevronRight size={17} /></button>
            </div>
          </div>
        </section>

        {walletMember && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <section className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Quản lý số dư</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">Điều chỉnh ví nước</h2>
                </div>
                <button onClick={() => setWalletMember(null)} className="rounded-xl p-2 text-gray-400 hover:bg-gray-100">
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-5 p-6">
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-xs text-emerald-700">Thành viên được chọn</p>
                  <p className="mt-1 font-bold text-emerald-950">{walletMember.fullName}</p>
                  <p className="mt-1 text-xs text-emerald-800">{walletMember.email}</p>
                  <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-900">
                    <Droplets size={16} />
                    Số dư hiện tại: {walletMember.waterBalance.toLocaleString("vi-VN")} giọt
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setWalletMode("add")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold ${walletMode === "add" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-gray-200 text-gray-500"}`}>
                    <Plus size={16} /> Cộng nước
                  </button>
                  <button onClick={() => setWalletMode("deduct")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold ${walletMode === "deduct" ? "border-rose-500 bg-rose-50 text-rose-700" : "border-gray-200 text-gray-500"}`}>
                    <Minus size={16} /> Trừ nước
                  </button>
                </div>

                <label className="block text-sm font-semibold text-slate-700">
                  Số giọt nước
                  <input type="number" min="1" max="100000" step="1"
                    value={walletAmount} onChange={e => setWalletAmount(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-emerald-600" />
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Lý do điều chỉnh
                  <textarea value={walletReason} onChange={e => setWalletReason(e.target.value)}
                    rows={3} maxLength={300}
                    placeholder="Ví dụ: Thưởng sự kiện, hỗ trợ khách hàng..."
                    className="mt-2 w-full resize-none rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-emerald-600" />
                </label>

                <button disabled={walletSaving} onClick={() => void adjustWallet()}
                  className={`w-full rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-50 ${walletMode === "add" ? "bg-emerald-700 hover:bg-emerald-800" : "bg-rose-600 hover:bg-rose-700"}`}>
                  {walletSaving ? "Đang cập nhật..." : walletMode === "add" ? "Xác nhận cộng nước" : "Xác nhận trừ nước"}
                </button>
              </div>
            </section>
          </div>
        )}

        <p className="mt-4 text-xs text-gray-400">Mọi thay đổi vai trò và trạng thái đều được ghi vào nhật ký quản trị.</p>
      </div>
    </main>
  );
}
