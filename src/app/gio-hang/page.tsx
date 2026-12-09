"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ShoppingBag, Trash2, Minus, Plus, ShoppingCart, CheckCircle2 } from "lucide-react";

type CartItem = {
  productId: string;
  name: string;
  price: number;
  imageUrl: string | null;
  stock: number;
  quantity: number;
};

type Customer = {
  fullName?: string;
  phone?: string | null;
};

const money = (value: number) =>
  new Intl.NumberFormat("vi-VN").format(value) + " ₫";

const CART_KEY = "comem_cart";

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [successOrder, setSuccessOrder] = useState("");
  const [customer, setCustomer] = useState<Customer>({});
  const [form, setForm] = useState({
    recipientName: "",
    phone: "",
    address: "",
    notes: "",
    paymentMethod: "COD",
  });

  function saveCart(next: CartItem[]) {
    setCart(next);
    localStorage.setItem(CART_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("comem-cart-updated"));
  }

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      setCart(Array.isArray(saved) ? saved : []);
    } catch {
      setCart([]);
    }
    setReady(true);

    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        const data = await response.json();
        return data.success ? data.user : null;
      })
      .then((user) => {
        if (!user) return;
        setCustomer(user);
        setForm((old) => ({
          ...old,
          recipientName: user.fullName || "",
          phone: user.phone || "",
        }));
      })
      .catch(() => {});
  }, []);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  function changeQuantity(productId: string, delta: number) {
    const next = cart.map((item) => {
      if (item.productId !== productId) return item;
      return {
        ...item,
        quantity: Math.max(1, Math.min(item.stock, item.quantity + delta)),
      };
    });
    saveCart(next);
  }

  function removeItem(productId: string) {
    saveCart(cart.filter((item) => item.productId !== productId));
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (cart.length === 0) {
      setMessage("Giỏ hàng của bạn đang trống.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        setMessage("Bạn cần đăng nhập trước khi đặt hàng. Vui lòng đăng nhập rồi quay lại giỏ hàng.");
        return;
      }

      if (!response.ok || !data.success) {
        setMessage(data.message || "Đặt hàng không thành công. Vui lòng kiểm tra lại.");
        return;
      }

      setSuccessOrder(data.order?.orderCode || "Đơn hàng đã được ghi nhận");
      saveCart([]);
      setForm((old) => ({ ...old, address: "", notes: "" }));
    } catch {
      setMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) {
    return <main className="min-h-screen bg-[#fbfcf8] p-10 text-center text-[#638451]">Đang tải giỏ hàng...</main>;
  }

  return (
    <main className="min-h-screen bg-[#fbfcf8] text-[#203b2b]">
      <header className="border-b border-[#e9eee5] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-xl font-bold text-[#315d3e]">Cỏ Mềm</Link>
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#638451] hover:text-[#315d3e]">
            <ArrowLeft size={17} /> Tiếp tục mua sắm
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-8">
          <p className="text-xs font-bold tracking-[.2em] text-[#78965e]">CỎ MỀM · MUA SẮM XANH</p>
          <h1 className="mt-2 text-3xl font-semibold">Giỏ hàng của bạn</h1>
          <p className="mt-2 text-sm text-[#899487]">Kiểm tra sản phẩm và điền thông tin để hoàn tất đơn hàng.</p>
        </div>

        {successOrder ? (
          <section className="rounded-3xl border border-[#dce9d5] bg-white p-8 text-center shadow-sm">
            <CheckCircle2 size={58} className="mx-auto text-[#638451]" />
            <h2 className="mt-5 text-2xl font-semibold text-[#315d3e]">Đặt hàng thành công!</h2>
            <p className="mt-3 text-sm text-[#718071]">Mã đơn hàng của bạn:</p>
            <p className="mt-2 text-xl font-bold text-[#315d3e]">{successOrder}</p>
            <p className="mt-3 text-sm text-[#899487]">Đơn hàng đang chờ xác nhận. Bạn có thể theo dõi trong lịch sử đơn hàng.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/lich-su-don-hang" className="rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">Xem đơn hàng</Link>
              <Link href="/" className="rounded-full border border-[#cbd9c5] px-6 py-3 text-sm font-semibold text-[#315d3e]">Tiếp tục mua sắm</Link>
            </div>
          </section>
        ) : cart.length === 0 ? (
          <section className="rounded-3xl border border-[#e7eee1] bg-white px-6 py-16 text-center">
            <ShoppingBag size={58} className="mx-auto text-[#9bb28a]" />
            <h2 className="mt-5 text-xl font-semibold">Giỏ hàng đang trống</h2>
            <p className="mt-2 text-sm text-[#899487]">Hãy chọn sản phẩm xanh mà bạn yêu thích nhé.</p>
            <Link href="/#products" className="mt-6 inline-flex rounded-full bg-[#315d3e] px-7 py-3 text-sm font-semibold text-white">Khám phá sản phẩm</Link>
          </section>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_.8fr]">
            <section className="rounded-3xl border border-[#e7eee1] bg-white p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Sản phẩm đã chọn</h2>
                <span className="text-sm text-[#899487]">{cart.length} sản phẩm</span>
              </div>

              <div className="space-y-5">
                {cart.map((item) => (
                  <article key={item.productId} className="flex gap-4 border-b border-[#edf1e9] pb-5 last:border-0 last:pb-0">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#f0f4e9]">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center"><ShoppingBag className="text-[#9bb28a]" /></div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{item.name}</h3>
                      <p className="mt-1 text-sm font-bold text-[#547b43]">{money(item.price)}</p>
                      <p className="mt-1 text-xs text-[#899487]">Tồn kho ghi nhận: {item.stock}</p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <button type="button" onClick={() => changeQuantity(item.productId, -1)} aria-label="Giảm số lượng" className="rounded-full border border-[#dce6d5] p-1.5"><Minus size={14} /></button>
                          <span className="min-w-5 text-center text-sm font-semibold">{item.quantity}</span>
                          <button type="button" disabled={item.quantity >= item.stock} onClick={() => changeQuantity(item.productId, 1)} aria-label="Tăng số lượng" className="rounded-full border border-[#dce6d5] p-1.5 disabled:opacity-40"><Plus size={14} /></button>
                        </div>
                        <button type="button" onClick={() => removeItem(item.productId)} className="inline-flex items-center gap-1 text-xs font-medium text-red-600"><Trash2 size={14} /> Xóa</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-[#e7eee1] bg-white p-5 sm:p-7">
              <h2 className="text-lg font-semibold">Thông tin nhận hàng</h2>
              {customer.fullName && <p className="mt-1 text-xs text-[#78965e]">Đã lấy thông tin từ tài khoản của bạn.</p>}

              <form onSubmit={placeOrder} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Họ và tên người nhận *</label>
                  <input required minLength={2} maxLength={120} value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="w-full rounded-xl border border-[#dfe8d9] px-4 py-3 text-sm outline-none focus:border-[#78965e]" placeholder="Nguyễn Văn A" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Số điện thoại *</label>
                  <input required minLength={9} maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-[#dfe8d9] px-4 py-3 text-sm outline-none focus:border-[#78965e]" placeholder="09xxxxxxxx" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Địa chỉ nhận hàng *</label>
                  <textarea required minLength={8} maxLength={500} rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-[#dfe8d9] px-4 py-3 text-sm outline-none focus:border-[#78965e]" placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Phương thức thanh toán *</label>
                  <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="w-full rounded-xl border border-[#dfe8d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#78965e]">
                    <option value="COD">Thanh toán khi nhận hàng (COD)</option>
                    <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                    <option value="MOMO">Ví MoMo</option>
                    <option value="VNPAY">VNPAY</option>
                  </select>
                  <p className="mt-1.5 text-xs text-[#899487]">Các phương thức điện tử hiện ghi nhận đơn và chờ xác nhận thanh toán.</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Ghi chú</label>
                  <textarea rows={2} maxLength={1000} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-xl border border-[#dfe8d9] px-4 py-3 text-sm outline-none focus:border-[#78965e]" placeholder="Ghi chú thêm cho đơn hàng (nếu có)" />
                </div>

                <div className="border-t border-[#edf1e9] pt-4">
                  <div className="flex justify-between text-sm text-[#718071]"><span>Tạm tính</span><span>{money(total)}</span></div>
                  <div className="mt-2 flex justify-between text-sm text-[#718071]"><span>Phí vận chuyển</span><span>Miễn phí</span></div>
                  <div className="mt-4 flex justify-between text-lg font-bold"><span>Tổng thanh toán</span><span className="text-[#315d3e]">{money(total)}</span></div>
                </div>

                {message && <p role="alert" className="rounded-xl bg-[#fff3ef] px-4 py-3 text-sm text-red-700">{message}</p>}

                <button type="submit" disabled={loading || cart.length === 0} className="w-full rounded-full bg-[#315d3e] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#244d36] disabled:cursor-not-allowed disabled:opacity-50">
                  {loading ? "Đang tạo đơn hàng..." : `Đặt hàng · ${money(total)}`}
                </button>
                <p className="text-center text-xs leading-5 text-[#899487]">Bằng việc đặt hàng, bạn xác nhận thông tin nhận hàng đã chính xác.</p>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
