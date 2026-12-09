"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Leaf, UserRound, Droplets, TreePine, History, LogOut,
  ArrowLeft, Sprout, LoaderCircle, RefreshCw, Bell, MapPin, Package, Pencil, Plus, CheckCircle2
} from "lucide-react";

type AccountData = {
  id: string;
  userCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: string;
  waterBalance: number;
  totalWaterEarned: number;
  createdAt: string;
  trees: {
    id: string;
    treeCode: string;
    name: string;
    region: string;
    type: string;
    stage: string;
    waterDrops: number;
    isCompleted: boolean;
    createdAt: string;
  }[];
  walletTransactions: {
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    description: string | null;
    createdAt: string;
  }[];
};

const transactionNames: Record<string, string> = {
  REGISTER_BONUS: "Thưởng đăng ký",
  LOGIN_BONUS: "Thưởng đăng nhập",
  DAILY_CHECKIN: "Điểm danh hằng ngày",
  SHARE_REWARD: "Thưởng chia sẻ",
  PURCHASE_REWARD: "Thưởng mua hàng",
  WATER_SENT: "Gửi nước tưới cây",
  ADMIN_ADJUSTMENT: "Điều chỉnh từ quản trị",
  REFUND_REVERSAL: "Hoàn trả giao dịch",
};

const stageNames: Record<string, string> = {
  SEED: "Gieo hạt",
  SAPLING: "Cây con",
  GROWING: "Đang phát triển",
  COMPLETE: "Hoàn thành",
};

const regionNames: Record<string, string> = {
  NORTH: "Miền Bắc",
  CENTRAL: "Miền Trung",
  SOUTH: "Miền Nam",
};


type AddressItem = {
  id: string; recipient: string; phone: string; province: string;
  district: string; ward: string; street: string; isDefault: boolean;
};
type NotificationItem = {
  id: string; title: string; message: string; type: string;
  isRead: boolean; link: string | null; createdAt: string;
};
type OrderItem = {
  id: string; orderCode: string; status: string; total: number;
  createdAt: string; items: { productName: string; quantity: number; lineTotal: number }[];
};

export default function AccountPage() {
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ fullName: "", phone: "" });
  const [addressForm, setAddressForm] = useState({
    recipient: "", phone: "", province: "", district: "", ward: "", street: "", isDefault: false,
  });
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  async function loadExtras() {
    try {
      const [orderRes, addressRes, notificationRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/account/addresses", { cache: "no-store" }),
        fetch("/api/account/notifications", { cache: "no-store" }),
      ]);
      const [orderData, addressData, notificationData] = await Promise.all([
        orderRes.json(), addressRes.json(), notificationRes.json(),
      ]);
      if (orderData.success) setOrders(orderData.orders || []);
      if (addressData.success) setAddresses(addressData.addresses || []);
      if (notificationData.success) setNotifications(notificationData.notifications || []);
    } catch (err) {
      console.error("ACCOUNT_EXTRAS_LOAD_ERROR:", err);
    }
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionLoading(true);
    setActionMessage("");
    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể lưu hồ sơ.");
      setEditingProfile(false);
      setActionMessage("Đã cập nhật thông tin cá nhân.");
      await loadAccount();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setActionLoading(false);
    }
  }

  async function addAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionLoading(true);
    setActionMessage("");
    try {
      const response = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addressForm),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể thêm địa chỉ.");
      setAddressForm({ recipient: "", phone: "", province: "", district: "", ward: "", street: "", isDefault: false });
      setShowAddressForm(false);
      setActionMessage("Đã thêm địa chỉ nhận hàng.");
      await loadExtras();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setActionLoading(false);
    }
  }

  async function addressAction(method: "PATCH" | "DELETE", id: string) {
    if (method === "DELETE" && !window.confirm("Bạn có chắc muốn xóa địa chỉ này?")) return;
    setActionLoading(true);
    try {
      const response = await fetch("/api/account/addresses", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể cập nhật địa chỉ.");
      setActionMessage(result.message);
      await loadExtras();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setActionLoading(false);
    }
  }

  async function markNotification(id?: string) {
    try {
      const response = await fetch("/api/account/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { all: true }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Không thể cập nhật thông báo.");
      await loadExtras();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : "Không thể cập nhật thông báo.");
    }
  }



  async function loadAccount() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/account/summary", { cache: "no-store" });
      const result = await response.json();

      if (response.status === 401) {
        window.location.href = "/";
        return;
      }

      if (!response.ok || !result.success) {
        setError(result.message || "Không thể tải dữ liệu.");
        return;
      }

      setData(result.user);
      setProfileForm({ fullName: result.user.fullName || "", phone: result.user.phone || "" });
      void loadExtras();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAccount();
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Asia/Ho_Chi_Minh",
    }).format(new Date(value));

  return (
    <main className="min-h-screen bg-[#f7f9f4] text-[#203b2b]">
      <header className="border-b border-[#e6ecdf] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf2e8] text-[#376847]">
              <Leaf size={23} />
            </span>
            <span className="text-xl font-bold">Cỏ Mềm</span>
          </Link>
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-[#55734e] hover:text-[#244d36]">
            <ArrowLeft size={17} /> Về trang chủ
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-widest text-[#78965e]">KHÔNG GIAN CỦA BẠN</p>
            <h1 className="mt-2 text-3xl font-semibold">Tài khoản của tôi</h1>
            <p className="mt-2 text-sm text-[#7d8978]">Quản lý thông tin, giọt nước và hành trình trồng cây.</p>
          </div>
          <button onClick={loadAccount} className="flex items-center gap-2 rounded-full border border-[#dce6d6] bg-white px-4 py-2.5 text-sm hover:bg-[#edf4e8]">
            <RefreshCw size={16} /> Làm mới
          </button>
        </div>

        {loading && (
          <div className="flex min-h-64 items-center justify-center gap-3 text-[#638451]">
            <LoaderCircle className="animate-spin" /> Đang tải dữ liệu tài khoản...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <p className="text-red-700">{error}</p>
            <button onClick={loadAccount} className="mt-4 rounded-full bg-[#315d3e] px-5 py-2 text-white">Thử lại</button>
          </div>
        )}

        {!loading && data && (
          <>
            <section className="grid gap-5 md:grid-cols-3">
              <div className="rounded-3xl bg-[#315d3e] p-6 text-white md:col-span-2">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
                    <UserRound size={28} />
                  </div>
                  <div>
                    <p className="text-sm text-white/70">Xin chào,</p>
                    <h2 className="text-2xl font-semibold">{data.fullName}</h2>
                    <p className="mt-1 text-xs text-white/70">Mã thành viên: {data.userCode}</p>
                  </div>
                </div>
                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="flex items-center gap-2 text-sm text-white/75"><Droplets size={17} /> Số dư giọt nước</p>
                    <p className="mt-2 text-3xl font-bold">{data.waterBalance.toLocaleString("vi-VN")}</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="flex items-center gap-2 text-sm text-white/75"><Sprout size={17} /> Tổng giọt đã tích lũy</p>
                    <p className="mt-2 text-3xl font-bold">{data.totalWaterEarned.toLocaleString("vi-VN")}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-[#e5ebdf] bg-white p-6">
                <h3 className="flex items-center gap-2 font-semibold"><UserRound size={19} /> Thông tin cá nhân</h3>
                <div className="mt-5 space-y-4 text-sm">
                  <div><p className="text-[#899486]">Họ và tên</p><p className="mt-1 font-medium">{data.fullName}</p></div>
                  <div><p className="text-[#899486]">Email</p><p className="mt-1 break-all font-medium">{data.email}</p></div>
                  <div><p className="text-[#899486]">Số điện thoại</p><p className="mt-1 font-medium">{data.phone || "Chưa cập nhật"}</p></div>
                  <div><p className="text-[#899486]">Ngày tham gia</p><p className="mt-1 font-medium">{formatDate(data.createdAt)}</p></div>
                  <div><p className="text-[#899486]">Vai trò</p><p className="mt-1 font-medium">{data.role}</p></div>
                </div>
                <button onClick={logout} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-[#e5eade] py-3 text-sm font-semibold hover:bg-[#f4f7f0]">
                  <LogOut size={16} /> Đăng xuất
                </button>
              </div>
            </section>

            <section className="mt-8 grid gap-5 md:grid-cols-2">
              <Link href="/cay-cua-toi" className="group rounded-3xl border border-[#e5ebdf] bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#62834e]"><TreePine size={25} /></span>
                  <span className="text-sm text-[#78965e] group-hover:underline">Xem chi tiết →</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">Cây của tôi</h3>
                <p className="mt-1 text-sm text-[#879184]">Bạn đang sở hữu {data.trees.length} cây.</p>
              </Link>
              <Link href="/lich-su-vi" className="group rounded-3xl border border-[#e5ebdf] bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#62834e]"><History size={25} /></span>
                  <span className="text-sm text-[#78965e] group-hover:underline">Xem chi tiết →</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">Lịch sử giọt nước</h3>
                <p className="mt-1 text-sm text-[#879184]">Theo dõi các khoản nhận và sử dụng giọt nước.</p>
              </Link>
            </section>

            <section className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-lg font-semibold"><TreePine size={21} /> Cây gần đây</h3>
                <Link href="/cay-cua-toi" className="text-sm font-medium text-[#638451] hover:underline">Xem tất cả</Link>
              </div>
              {data.trees.length === 0 ? (
                <div className="py-10 text-center">
                  <Sprout className="mx-auto text-[#91a783]" size={35} />
                  <p className="mt-3 font-medium">Bạn chưa có cây nào</p>
                  <p className="mt-1 text-sm text-[#899486]">Hãy bắt đầu hành trình gieo mầm xanh.</p>
                  <Link href="/trong-cay" className="mt-4 inline-flex rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">Trồng cây ngay</Link>
                </div>
              ) : (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {data.trees.slice(0, 4).map((tree) => (
                    <div key={tree.id} className="rounded-2xl bg-[#f6f8f2] p-4">
                      <p className="font-semibold">{tree.name}</p>
                      <p className="mt-1 text-xs text-[#84917e]">{tree.treeCode} · {regionNames[tree.region] || tree.region}</p>
                      <div className="mt-3 flex justify-between text-sm">
                        <span>{stageNames[tree.stage] || tree.stage}</span>
                        <span className="font-semibold text-[#638451]">{tree.waterDrops} giọt</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-semibold"><History size={21} /> Giao dịch gần đây</h3>
                <Link href="/lich-su-vi" className="text-sm font-medium text-[#638451] hover:underline">Xem tất cả</Link>
              </div>
              {data.walletTransactions.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#899486]">Chưa có giao dịch nào.</p>
              ) : (
                <div className="mt-4 divide-y divide-[#edf0e9]">
                  {data.walletTransactions.slice(0, 5).map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between gap-4 py-4">
                      <div>
                        <p className="text-sm font-semibold">{transactionNames[transaction.type] || transaction.type}</p>
                        <p className="mt-1 text-xs text-[#899486]">{transaction.description || formatDate(transaction.createdAt)}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`font-semibold ${transaction.amount >= 0 ? "text-[#568447]" : "text-red-600"}`}>
                          {transaction.amount > 0 ? "+" : ""}{transaction.amount} giọt
                        </p>
                        <p className="mt-1 text-xs text-[#899486]">Số dư: {transaction.balanceAfter}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </section>

            {actionMessage && (
              <div className="mt-6 rounded-xl border border-[#dce8d5] bg-[#edf5e9] px-4 py-3 text-sm text-[#416d3b]">
                {actionMessage}
              </div>
            )}

            <section className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-lg font-semibold"><Pencil size={20} /> Chỉnh sửa hồ sơ</h3>
                <button type="button" onClick={() => setEditingProfile(!editingProfile)} className="rounded-full border border-[#dce6d6] px-4 py-2 text-sm font-semibold text-[#55734e]">
                  {editingProfile ? "Đóng" : "Cập nhật thông tin"}
                </button>
              </div>
              {editingProfile && (
                <form onSubmit={saveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium">Họ và tên
                    <input required minLength={2} maxLength={120} value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe8d9] px-4 py-3 font-normal outline-none focus:border-[#78965e]" />
                  </label>
                  <label className="text-sm font-medium">Số điện thoại
                    <input minLength={9} maxLength={20} value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="mt-2 w-full rounded-xl border border-[#dfe8d9] px-4 py-3 font-normal outline-none focus:border-[#78965e]" placeholder="09xxxxxxxx" />
                  </label>
                  <div className="sm:col-span-2">
                    <button disabled={actionLoading} className="rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">{actionLoading ? "Đang lưu..." : "Lưu thay đổi"}</button>
                    <p className="mt-2 text-xs text-[#899486]">Email và mã thành viên được giữ nguyên.</p>
                  </div>
                </form>
              )}
            </section>

            <section className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-lg font-semibold"><MapPin size={21} /> Sổ địa chỉ nhận hàng</h3>
                <button type="button" onClick={() => setShowAddressForm(!showAddressForm)} className="inline-flex items-center gap-2 rounded-full bg-[#315d3e] px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Thêm địa chỉ</button>
              </div>

              {showAddressForm && (
                <form onSubmit={addAddress} className="mt-5 grid gap-3 rounded-2xl bg-[#f7f9f4] p-4 sm:grid-cols-2">
                  {([
                    ["recipient", "Tên người nhận"], ["phone", "Số điện thoại"],
                    ["province", "Tỉnh / Thành phố"], ["district", "Quận / Huyện"],
                    ["ward", "Phường / Xã"], ["street", "Số nhà, tên đường"],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="text-sm font-medium">{label}
                      <input required value={addressForm[key]} onChange={(e) => setAddressForm({ ...addressForm, [key]: e.target.value })} className="mt-1.5 w-full rounded-xl border border-[#dfe8d9] bg-white px-3 py-2.5 font-normal outline-none focus:border-[#78965e]" />
                    </label>
                  ))}
                  <label className="flex items-center gap-2 text-sm sm:col-span-2">
                    <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })} />
                    Đặt làm địa chỉ mặc định
                  </label>
                  <div className="flex gap-2 sm:col-span-2">
                    <button disabled={actionLoading} className="rounded-full bg-[#315d3e] px-5 py-2.5 text-sm font-semibold text-white">Lưu địa chỉ</button>
                    <button type="button" onClick={() => setShowAddressForm(false)} className="rounded-full border px-5 py-2.5 text-sm">Hủy</button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#899486]">Bạn chưa lưu địa chỉ nhận hàng nào.</p>
              ) : (
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {addresses.map((address) => (
                    <div key={address.id} className="rounded-2xl border border-[#e8eee3] p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{address.recipient}</p>
                        {address.isDefault && <span className="rounded-full bg-[#edf5e9] px-2.5 py-1 text-xs font-semibold text-[#557b45]">Mặc định</span>}
                      </div>
                      <p className="mt-1 text-sm text-[#718071]">{address.phone}</p>
                      <p className="mt-2 text-sm leading-6">{address.street}, {address.ward}, {address.district}, {address.province}</p>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                        {!address.isDefault && <button type="button" onClick={() => addressAction("PATCH", address.id)} className="text-[#557b45]">Đặt mặc định</button>}
                        <button type="button" onClick={() => addressAction("DELETE", address.id)} className="text-red-600">Xóa địa chỉ</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-lg font-semibold"><Package size={21} /> Đơn hàng của tôi</h3>
                <Link href="/lich-su-don-hang" className="text-sm font-medium text-[#638451] hover:underline">Lịch sử đầy đủ →</Link>
              </div>
              {orders.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#899486]">Chưa có đơn hàng nào.</p>
              ) : (
                <div className="mt-4 divide-y divide-[#edf0e9]">
                  {orders.slice(0, 5).map((order) => (
                    <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div>
                        <p className="font-semibold">{order.orderCode}</p>
                        <p className="mt-1 text-xs text-[#899486]">{formatDate(order.createdAt)} · {order.items?.length || 0} sản phẩm</p>
                        <p className="mt-1 text-xs text-[#638451]">{order.status}</p>
                      </div>
                      <p className="font-bold text-[#315d3e]">{new Intl.NumberFormat("vi-VN").format(order.total)} ₫</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8 rounded-3xl border border-[#e5ebdf] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-lg font-semibold"><Bell size={21} /> Thông báo</h3>
                {notifications.some((item) => !item.isRead) && (
                  <button type="button" onClick={() => markNotification()} className="text-sm font-semibold text-[#638451] hover:underline">Đánh dấu tất cả đã đọc</button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#899486]">Bạn chưa có thông báo nào.</p>
              ) : (
                <div className="mt-4 divide-y divide-[#edf0e9]">
                  {notifications.slice(0, 10).map((item) => (
                    <div key={item.id} className={`flex items-start gap-3 py-4 ${!item.isRead ? "bg-[#f8faf5]" : ""}`}>
                      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.isRead ? "bg-[#d5ddd0]" : "bg-[#6c9854]"}`} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{item.title}</p>
                        <p className="mt-1 text-sm leading-6 text-[#718071]">{item.message}</p>
                        <p className="mt-1 text-xs text-[#899486]">{formatDate(item.createdAt)}</p>
                        {item.link && <Link href={item.link} className="mt-2 inline-block text-xs font-semibold text-[#638451] hover:underline">Xem chi tiết →</Link>}
                      </div>
                      {!item.isRead && <button type="button" onClick={() => markNotification(item.id)} className="shrink-0 text-xs font-semibold text-[#638451]">Đã đọc</button>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
