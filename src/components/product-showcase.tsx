"use client";

import { useEffect, useState } from "react";
import { Package, Search, ShoppingCart, Zap } from "lucide-react";

type Category = { id: string; name: string; slug: string };
type CartItem = {
  productId: string;
  name: string;
  price: number;
  imageUrl: string | null;
  stock: number;
  quantity: number;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  imageUrl: string | null;
  isFeatured: boolean;
  category: Category | null;
};

const money = (value: number) =>
  new Intl.NumberFormat("vi-VN").format(value) + " ₫";

export default function ProductShowcase() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [keyword, setKeyword] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [cartMessage, setCartMessage] = useState("");

  useEffect(() => {
    const refreshCart = () => {
      try {
        const cart = JSON.parse(localStorage.getItem("comem_cart") || "[]");
        setCartCount(
          Array.isArray(cart)
            ? cart.reduce((sum: number, item: CartItem) => sum + item.quantity, 0)
            : 0
        );
      } catch {
        setCartCount(0);
      }
    };

    refreshCart();
    window.addEventListener("storage", refreshCart);
    window.addEventListener("comem-cart-updated", refreshCart);
    return () => {
      window.removeEventListener("storage", refreshCart);
      window.removeEventListener("comem-cart-updated", refreshCart);
    };
  }, []);

  function addToCart(product: Product, buyNow = false) {
    if (product.stock <= 0) return;

    try {
      const current: CartItem[] = JSON.parse(localStorage.getItem("comem_cart") || "[]");
      const cart = Array.isArray(current) ? current : [];
      const existing = cart.find((item) => item.productId === product.id);

      if (existing) {
        if (existing.quantity >= product.stock) {
          setCartMessage("Số lượng sản phẩm đã đạt giới hạn tồn kho.");
          return;
        }
        existing.quantity += 1;
      } else {
        cart.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          stock: product.stock,
          quantity: 1,
        });
      }

      localStorage.setItem("comem_cart", JSON.stringify(cart));
      setCartCount(cart.reduce((sum, item) => sum + item.quantity, 0));
      window.dispatchEvent(new Event("comem-cart-updated"));
      setCartMessage(`Đã thêm "${product.name}" vào giỏ hàng.`);

      if (buyNow) window.location.href = "/gio-hang";
    } catch {
      setCartMessage("Không thể lưu giỏ hàng. Vui lòng thử lại.");
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/products", { cache: "no-store" });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Không thể tải sản phẩm.");
        }

        if (!cancelled) {
          setProducts(data.products || []);
          setCategories(data.categories || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Lỗi kết nối máy chủ.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  const filtered = products.filter((product) => {
    const q = keyword.trim().toLowerCase();
    const matchesKeyword = !q ||
      `${product.name} ${product.description || ""} ${product.category?.name || ""}`
        .toLowerCase().includes(q);
    const matchesCategory = !categoryId || product.category?.id === categoryId;
    return matchesKeyword && matchesCategory;
  });

  return (
    <section id="products" className="mx-auto max-w-7xl px-5 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">GÓC SỐNG XANH</p>
          <h2 className="mt-3 text-3xl font-semibold">Khám phá sản phẩm</h2>
          <p className="mt-2 text-sm text-[#899487]">Sản phẩm đang kinh doanh được cập nhật trực tiếp từ Cỏ Mềm.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-[#78965e]">{products.length} sản phẩm</span>
          <a href="/gio-hang" className="inline-flex items-center gap-2 rounded-full bg-[#315d3e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#244d36]">
            <ShoppingCart size={17} /> Giỏ hàng ({cartCount})
          </a>
        </div>
      </div>

      {cartMessage && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#edf6e9] px-4 py-3 text-sm text-[#416d3b]">
          <span>{cartMessage}</span>
          <button type="button" onClick={() => setCartMessage("")} className="font-bold">×</button>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-4">
        <label id="product-search" className="flex w-full max-w-md items-center gap-3 rounded-full border border-[#e1e8dc] bg-white px-5 py-3">
          <Search size={18} className="shrink-0 text-[#78965e]" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm tên, mô tả hoặc danh mục sản phẩm..."
            aria-label="Tìm sản phẩm"
            className="w-full bg-transparent text-sm outline-none"
          />
          {keyword && (
            <button type="button" onClick={() => setKeyword("")} className="text-xs font-semibold text-[#63884d]">Xóa</button>
          )}
        </label>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setCategoryId("")}
              className={`rounded-full px-4 py-2 text-xs font-semibold ${!categoryId ? "bg-[#315d3e] text-white" : "border border-[#e1e8dc] bg-white text-[#63884d]"}`}>
              Tất cả
            </button>
            {categories.map((category) => (
              <button type="button" key={category.id} onClick={() => setCategoryId(category.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${categoryId === category.id ? "bg-[#315d3e] text-white" : "border border-[#e1e8dc] bg-white text-[#63884d]"}`}>
                {category.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-8 rounded-3xl bg-[#f5f7f1] px-5 py-14 text-center text-sm text-[#899487]">Đang tải sản phẩm...</div>
      ) : error ? (
        <div className="mt-8 rounded-3xl bg-[#fff5f2] px-5 py-10 text-center text-sm text-red-700">
          {error}
          <button type="button" onClick={() => window.location.reload()} className="ml-2 font-semibold underline">Tải lại</button>
        </div>
      ) : filtered.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => (
            <article key={product.id} className="group overflow-hidden rounded-3xl border border-[#e9eee5] bg-white transition hover:-translate-y-1 hover:shadow-lg">
              <div className="relative aspect-[4/3] overflow-hidden bg-[#f0f4e9]">
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.imageUrl} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                  <div className="flex h-full items-center justify-center text-[#8da77b]"><Package size={54} strokeWidth={1.2} /></div>
                )}
                {product.isFeatured && <span className="absolute left-3 top-3 rounded-full bg-[#315d3e] px-3 py-1 text-xs font-semibold text-white">Nổi bật</span>}
                {product.stock <= 0 && <span className="absolute right-3 top-3 rounded-full bg-[#6b7168] px-3 py-1 text-xs font-semibold text-white">Hết hàng</span>}
              </div>
              <div className="p-5">
                {product.category && <p className="text-[11px] font-semibold uppercase tracking-wide text-[#78965e]">{product.category.name}</p>}
                <h3 className="mt-2 line-clamp-2 min-h-12 font-semibold text-[#203b2b]">{product.name}</h3>
                {product.description && <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[#899487]">{product.description}</p>}
                <div className="mt-4 flex flex-wrap items-baseline gap-2">
                  <span className="text-lg font-bold text-[#315d3e]">{money(product.price)}</span>
                  {product.compareAtPrice != null && product.compareAtPrice > product.price && (
                    <span className="text-xs text-[#9aa596] line-through">{money(product.compareAtPrice)}</span>
                  )}
                </div>
                <p className="mt-2 text-xs text-[#899487]">{product.stock > 0 ? `Còn ${product.stock} sản phẩm` : "Tạm hết hàng"}</p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => addToCart(product)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#315d3e] px-3 py-2.5 text-xs font-semibold text-[#315d3e] transition hover:bg-[#edf4e8] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ShoppingCart size={15} /> Thêm giỏ
                  </button>
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => addToCart(product, true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#315d3e] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#244d36] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Zap size={15} /> Mua ngay
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-3xl bg-[#f5f7f1] px-5 py-14 text-center">
          <Package className="mx-auto text-[#8da77b]" size={38} />
          <p className="mt-4 font-semibold text-[#526b50]">{products.length === 0 ? "Sản phẩm đang được cập nhật" : "Không tìm thấy sản phẩm phù hợp"}</p>
          <p className="mt-2 text-sm text-[#899487]">{products.length === 0 ? "Sản phẩm sẽ xuất hiện tại đây khi Admin đăng bán." : "Thử đổi từ khóa hoặc danh mục nhé."}</p>
          {(keyword || categoryId) && (
            <button type="button" onClick={() => { setKeyword(""); setCategoryId(""); }} className="mt-4 text-sm font-semibold text-[#63884d] underline">Xóa bộ lọc</button>
          )}
        </div>
      )}
    </section>
  );
}
