"use client";

import { useEffect, useState } from "react";
import ProductShowcase from "@/components/product-showcase";
import BannerShowcase from "@/components/banner-showcase";
import {
  Leaf, Menu, ShoppingBag, UserRound, Droplets, TreePine,
  Sprout, ArrowRight, Heart, ShieldCheck, LogOut, X, CheckCircle2, Share2,
  Search, ShoppingCart, User, BookOpen, MapPin, Mail, Phone, Star
} from "lucide-react";

type User = {
  id: string;
  userCode: string;
  fullName: string;
  email: string;
  role: string;
  waterBalance: number;
  avatarUrl?: string | null;
};

type CommunityTree = {
  id: string;
  treeCode: string;
  name: string;
  region: string;
  stage: string;
  waterDrops: number;
  progress: number;
  isCompleted: boolean;
  imageUrl: string | null;
  owner: { id: string; fullName: string; userCode: string; avatarUrl: string | null };
};

type LeaderboardMember = {
  id: string;
  fullName: string;
  userCode: string;
  avatarUrl: string | null;
  totalWaterEarned: number;
  rank: number;
};

type TreeItem = {
  id: string;
  treeCode: string;
  name: string;
  region: string;
  stage: string;
  waterDrops: number;
  isCompleted: boolean;
  createdAt: string;
};

export default function Home() {
  const [modal, setModal] = useState<"login" | "register" | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInLoading, setCheckInLoading] = useState(false);
  const [checkInMessage, setCheckInMessage] = useState("");
  const [checkInReady, setCheckInReady] = useState(false);
  const [shareRewarded, setShareRewarded] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [myTrees, setMyTrees] = useState<TreeItem[]>([]);
  const [treesLoading, setTreesLoading] = useState(false);
  const [communityTrees, setCommunityTrees] = useState<CommunityTree[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardMember[]>([]);
  const [communityLoading, setCommunityLoading] = useState(true);
  const [wateringTreeId, setWateringTreeId] = useState<string | null>(null);
  const [wateringAmount, setWateringAmount] = useState(5);
  const [wateringLoading, setWateringLoading] = useState(false);
  const [wateringMessage, setWateringMessage] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState<string | null>(null);
  const [petData, setPetData] = useState<any>(null);
  const [petLoading, setPetLoading] = useState(false);
  const [petMessage, setPetMessage] = useState("");
  const [petCareLoading, setPetCareLoading] = useState(false);
  const [petOpen, setPetOpen] = useState(false);




  useEffect(() => {
    if (!user) {
      setPetData(null);
      return;
    }

    let cancelled = false;
    setPetLoading(true);

    fetch("/api/pet", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success) setPetData(data);
      })
      .catch(() => {
        if (!cancelled) setPetMessage("Chưa thể tải thông tin Bé Cỏ Mềm.");
      })
      .finally(() => {
        if (!cancelled) setPetLoading(false);
      });



  return () => { cancelled = true; };
  }, [user?.id]);

  async function careForPet() {
    if (!user) {
      setModal("login");
      return;
    }

    if (user.waterBalance < 5) {
      setPetMessage("Bạn cần ít nhất 5 giọt nước để chăm sóc Bé Cỏ.");
      return;
    }

    setPetCareLoading(true);
    setPetMessage("");

    try {
      const response = await fetch("/api/pet", { method: "POST" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        setPetMessage(data.message || "Chăm sóc chưa thành công. Vui lòng thử lại.");
        const me = await fetch("/api/auth/me", { cache: "no-store" }).then(r => r.json());
        if (me.success) setUser(me.user);
        return;
      }

      setPetData(data);
      setUser(current => current ? { ...current, waterBalance: data.waterBalance } : current);
      setPetMessage("Bé Cỏ vui lắm! Cảm ơn bạn đã chăm sóc bé 🌱");
    } catch {
      setPetMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setPetCareLoading(false);
    }
  }


  useEffect(() => {
    let cancelled = false;

    fetch("/api/site-settings/homepage-image", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success) setHeroImageUrl(data.imageUrl || null);
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadCommunity() {
      try {
        const response = await fetch("/api/community", { cache: "no-store" });
        const data = await response.json();

        if (!cancelled && data.success) {
          setCommunityTrees(data.trees || []);
          setLeaderboard(data.leaderboard || []);
        }
      } catch {
        // Giữ giao diện an toàn nếu máy chủ tạm thời không kết nối.
      } finally {
        if (!cancelled) setCommunityLoading(false);
      }
    }

    loadCommunity();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setUser(data.user);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setShareRewarded(false);
      setShareMessage("");
      return;
    }

    let cancelled = false;
    fetch("/api/rewards/share", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success) {
          setShareRewarded(data.rewarded);
          if (data.rewarded) setShareMessage("Bạn đã hoàn thành nhiệm vụ chia sẻ.");
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setMyTrees([]);
      return;
    }

    let cancelled = false;
    setTreesLoading(true);

    fetch("/api/trees", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success) setMyTrees(data.trees || []);
      })
      .catch(() => {
        if (!cancelled) setMyTrees([]);
      })
      .finally(() => {
        if (!cancelled) setTreesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setCheckedIn(false);
      setCheckInReady(false);
      setCheckInMessage("");
      return;
    }

    let cancelled = false;

    fetch("/api/rewards/check-in")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data.success) {
          setCheckedIn(data.checkedIn);
          setCheckInReady(true);
          setUser((current) =>
            current ? { ...current, waterBalance: data.waterBalance } : current
          );
        } else {
          setCheckInMessage(data.message || "Không thể tải trạng thái điểm danh.");
        }
      })
      .catch(() => {
        if (!cancelled) setCheckInMessage("Không thể kết nối máy chủ.");
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  async function handleCheckIn() {
    if (!user || checkedIn || checkInLoading) return;

    setCheckInLoading(true);
    setCheckInMessage("");

    try {
      const response = await fetch("/api/rewards/check-in", {
        method: "POST",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        setCheckInMessage(data.message || "Điểm danh thất bại. Vui lòng thử lại.");
        return;
      }

      setCheckedIn(true);
      setCheckInReady(true);
      setUser((current) =>
        current ? { ...current, waterBalance: data.waterBalance } : current
      );
      setCheckInMessage(data.message);
    } catch {
      setCheckInMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setCheckInLoading(false);
    }
  }

  function openSharePost() {
    const url = window.location.origin;
    const quote = "Cùng Cỏ Mềm lan tỏa hành trình xanh, góp từng giọt nước ươm một mầm cây!";
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(quote)}`;
    window.open(facebookUrl, "_blank", "noopener,noreferrer");
  }

  async function confirmShareReward() {
    if (!user || shareRewarded || shareLoading) return;

    setShareLoading(true);
    setShareMessage("");

    try {
      const response = await fetch("/api/rewards/share", { method: "POST" });
      const data = await response.json();

      if (!response.ok || !data.success) {
        setShareMessage(data.message || "Không thể xác nhận nhiệm vụ.");
        return;
      }

      setShareRewarded(true);
      setUser((current) =>
        current ? { ...current, waterBalance: data.waterBalance } : current
      );
      setShareMessage(data.message);
    } catch {
      setShareMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setShareLoading(false);
    }
  }

  async function submitAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint = modal === "register"
        ? "/api/auth/register"
        : "/api/auth/login";

      const payload = modal === "register"
        ? { fullName, email, password, phone }
        : { email, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setMessage(data.message || "Có lỗi xảy ra. Vui lòng thử lại.");
        return;
      }

      setUser(data.user);
      setMessage(data.message);
      setPassword("");

      window.setTimeout(() => setModal(null), 1200);
    } catch {
      setMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCheckedIn(false);
    setCheckInReady(false);
    setCheckInMessage("");
    setMessage("");
  }


  async function handleWaterTree(treeId: string) {
    if (!user || wateringLoading) return;

    const communityTarget = communityTrees.find((tree) => tree.id === treeId);
    const isOtherUsersTree = Boolean(
      communityTarget && communityTarget.owner.id !== user.id
    );
    const amount = isOtherUsersTree ? 5 : wateringAmount;

    if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
      setWateringMessage("Số giọt nước không hợp lệ.");
      return;
    }

    if (amount > user.waterBalance) {
      setWateringMessage("Số dư giọt nước không đủ.");
      return;
    }

    setWateringLoading(true);
    setWateringMessage("");

    try {
      const response = await fetch("/api/trees/water", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          treeId,
          amount,
          idempotencyKey: crypto.randomUUID(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setWateringMessage(result.message || "Tưới cây thất bại.");
        return;
      }

      setUser((current) =>
        current ? { ...current, waterBalance: result.waterBalance } : current
      );

      setMyTrees((current) =>
        current.map((tree) =>
          tree.id === treeId
            ? {
                ...tree,
                waterDrops: result.tree.waterDrops,
                stage: result.tree.stage,
                isCompleted: result.tree.isCompleted,
              }
            : tree
        )
      );

      setCommunityTrees((current) =>
        current.map((tree) =>
          tree.id === treeId
            ? {
                ...tree,
                waterDrops: result.tree.waterDrops,
                stage: result.tree.stage,
                progress: Math.min(100, Math.round((result.tree.waterDrops / 300) * 100)),
              }
            : tree
        )
      );

      setWateringMessage(result.message || "Tưới cây thành công!");
      setWateringTreeId(null);
    } catch {
      setWateringMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setWateringLoading(false);
    }
  }


  return (
    <main className="min-h-screen bg-[#fbfcf8] text-[#203b2b]">
      <div className="bg-[#244d36] px-4 py-2 text-center text-xs tracking-wide text-white sm:text-sm">
        Mỗi hành động xanh hôm nay – Góp thêm một mầm sống ngày mai 🌱
      </div>

      <header className="sticky top-0 z-30 border-b border-[#e9eee5] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <a href="#" className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf2e8] text-[#376847]">
              <Leaf size={23} />
            </span>
            <span>
              <span className="block text-xl font-bold tracking-tight">Cỏ Mềm</span>
              <span className="block text-[9px] font-medium tracking-[.25em] text-[#78917b]">SỐNG XANH MỖI NGÀY</span>
            </span>
          </a>

          <nav className="hidden items-center gap-4 text-sm font-medium lg:flex">
            <a className="hover:text-[#6d9a55]" href="#home">Trang chủ</a>
            <a className="hover:text-[#6d9a55]" href="#products">Sản phẩm</a>
            <a className="hover:text-[#6d9a55]" href="#campaign">Chương trình xanh</a>
            <a className="hover:text-[#6d9a55]" href="#trees">Vườn cây</a>
            <a className="hover:text-[#6d9a55]" href="/trong-cay">Trồng cây</a>
            <a className="hover:text-[#6d9a55]" href="/cay-cua-toi">Cây của tôi</a>
            <a className="hover:text-[#6d9a55]" href="/tuoi-cay">Tưới cây</a>
            <a className="hover:text-[#6d9a55]" href="/gio-hang">Giỏ hàng</a>
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            <a href="#product-search" title="Tìm kiếm sản phẩm" className="rounded-full border border-[#e5eadf] p-2 text-[#52734b] hover:bg-[#f2f6ef]">
              <Search size={18} />
            </a>
            <a href="/tai-khoan" title="Tài khoản" className="rounded-full border border-[#e5eadf] p-2 text-[#52734b] hover:bg-[#f2f6ef]">
              <User size={18} />
            </a>
            {user ? (
              <>
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="Ảnh đại diện" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full border border-[#e5eadf] object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4e8] font-semibold text-[#52734b]">{user.fullName.charAt(0).toUpperCase()}</span>
                )}
                <div className="text-right">
                  <p className="text-sm font-semibold">{user.fullName}</p>
                  <p className="flex items-center justify-end gap-1 text-xs text-[#71914f]">
                    <Droplets size={13} /> {user.waterBalance} giọt nước
                  </p>
                </div>
                <button onClick={logout} title="Đăng xuất" className="rounded-full border border-[#e5eadf] p-2 hover:bg-[#f2f6ef]">
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <button onClick={() => { setModal("login"); setMessage(""); }} className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-[#f2f6ef]">Đăng nhập</button>
                <button onClick={() => { setModal("register"); setMessage(""); }} className="rounded-full bg-[#315d3e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#244d36]">Tham gia ngay</button>
              </>
            )}
          </div>

          <button className="rounded-lg p-2 lg:hidden" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Mở menu">
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>

        {mobileMenu && (
          <div className="border-t border-[#e9eee5] bg-white px-5 py-4 lg:hidden">
            <div className="flex flex-col gap-4 text-sm">
              <a href="#home" onClick={() => setMobileMenu(false)}>Trang chủ</a>
              <a href="#products" onClick={() => setMobileMenu(false)}>Sản phẩm</a>
              <a href="#campaign" onClick={() => setMobileMenu(false)}>Chương trình xanh</a>
              <a href="#trees" onClick={() => setMobileMenu(false)}>Vườn cây cộng đồng</a>
              <a href="#stories" onClick={() => setMobileMenu(false)}>Sống xanh</a>
              <hr className="border-[#e5eadf]" />
              <a href="/trong-cay" onClick={() => setMobileMenu(false)}>Trồng cây</a>
              <a href="/cay-cua-toi" onClick={() => setMobileMenu(false)}>Cây của tôi</a>
              <a href="/tuoi-cay" onClick={() => setMobileMenu(false)}>Tưới cây</a>
              <a href="/gio-hang" onClick={() => setMobileMenu(false)}>Giỏ hàng</a>
              <a href="/lich-su-don-hang" onClick={() => setMobileMenu(false)}>Lịch sử đơn hàng</a>
              <a href="/lich-su-vi" onClick={() => setMobileMenu(false)}>Lịch sử ví</a>
              <a href="/tai-khoan" onClick={() => setMobileMenu(false)}>Tài khoản</a>
              {!user && <button onClick={() => { setModal("login"); setMobileMenu(false); }} className="text-left font-semibold">Đăng nhập / Đăng ký</button>}
              {user && <button onClick={logout} className="text-left font-semibold">Đăng xuất</button>}
            </div>
          </div>
        )}
      </header>

      <BannerShowcase />

      <section id="home" className="relative overflow-hidden">
        <div className="absolute -right-24 -top-20 h-96 w-96 rounded-full bg-[#e9f1df] blur-3xl" />
        <div className="absolute -bottom-32 left-0 h-80 w-80 rounded-full bg-[#f1f2df] blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#dce8d5] bg-white px-4 py-2 text-xs font-semibold text-[#66864e]">
              <Sprout size={15} /> SỐNG XANH – GIEO MẦM TƯƠNG LAI
            </span>
            <h1 className="mt-7 max-w-xl text-4xl font-semibold leading-[1.16] tracking-tight sm:text-5xl lg:text-6xl">
              Chọn điều <span className="font-serif italic text-[#719451]">lành</span>,
              <br />gieo mầm <span className="text-[#719451]">xanh</span>
              <br />cho ngày mai.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-[#718071]">
              Khám phá những sản phẩm thiên nhiên, tích lũy giọt nước và cùng Cỏ Mềm nuôi dưỡng những mầm cây xanh cho tương lai.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#products" className="inline-flex items-center gap-2 rounded-full bg-[#315d3e] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#244d36]">
                Khám phá sản phẩm <ArrowRight size={17} />
              </a>
              <a href="#campaign" className="rounded-full border border-[#cbd9c5] bg-white px-7 py-3.5 text-sm font-semibold text-[#315d3e] hover:bg-[#f3f7ef]">
                Tìm hiểu chương trình
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-7 text-sm text-[#718071]">
              <span className="flex items-center gap-2"><Leaf size={17} className="text-[#719451]" /> Thành phần thiên nhiên</span>
              <span className="flex items-center gap-2"><Heart size={17} className="text-[#719451]" /> Lan tỏa điều tử tế</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[530px]">
            <div className="relative flex aspect-[1.08] items-center justify-center overflow-hidden rounded-[44%_44%_35%_35%] bg-[#e7efdf]">
              {heroImageUrl ? (
                <img
                  src={heroImageUrl}
                  alt="Hình ảnh hành trình gieo mầm xanh Cỏ Mềm"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <>
                  <div className="absolute left-8 top-10 h-28 w-28 rounded-full bg-white/40 blur-xl" />
                  <div className="absolute bottom-0 h-[43%] w-full rounded-t-[50%] bg-[#cbdcbb]" />
                  <div className="absolute bottom-[20%] h-[48%] w-[3px] rounded-full bg-[#64834c]" />
                  <div className="absolute bottom-[43%] left-[27%] h-20 w-32 rotate-[28deg] rounded-[100%_0_100%_0] bg-[#789e5b]" />
                  <div className="absolute bottom-[55%] right-[22%] h-24 w-36 -rotate-[25deg] rounded-[100%_0_100%_0] bg-[#91b578]" />
                  <div className="absolute bottom-[65%] left-[43%] h-16 w-24 -rotate-[15deg] rounded-[100%_0_100%_0] bg-[#a6c58d]" />
                  <div className="absolute bottom-[10%] left-[12%] h-12 w-12 rounded-full bg-[#a7bd8b]/50 blur-sm" />
                  <div className="absolute bottom-[8%] right-[12%] h-20 w-20 rounded-full bg-[#a7bd8b]/50 blur-sm" />
                  <div className="absolute left-5 top-8 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                    <p className="text-xs text-[#7d9276]">Mỗi giọt nước</p>
                    <p className="mt-1 font-semibold text-[#315d3e]">Nuôi dưỡng mầm xanh</p>
                  </div>
                  <div className="absolute bottom-8 right-5 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                    <p className="text-xs text-[#7d9276]">Hành trình của bạn</p>
                    <p className="mt-1 flex items-center gap-1 font-semibold text-[#315d3e]"><TreePine size={16} /> Bắt đầu từ hôm nay</p>
                  </div>
                </>
              )}
            </div>
            <div className="absolute -right-3 top-1/3 flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#739852] shadow-lg">
              <Leaf size={30} />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#edf0e8] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-8 md:grid-cols-4">
          {[
            { icon: <Leaf />, title: "Sản phẩm xanh", desc: "Lựa chọn có ý thức" },
            { icon: <Droplets />, title: "Tích lũy giọt nước", desc: "Mỗi hành động đều có giá trị" },
            { icon: <TreePine />, title: "Nuôi dưỡng cây", desc: "Theo dõi hành trình phát triển" },
            { icon: <Heart />, title: "Kết nối cộng đồng", desc: "Cùng nhau lan tỏa điều lành" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#edf4e8] text-[#6c9255]">{item.icon}</span>
              <div><p className="text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-[#8a9886]">{item.desc}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section id="campaign" className="mx-auto max-w-7xl px-5 py-20">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">CHƯƠNG TRÌNH XANH</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">Góp từng giọt nước,<br /><span className="font-serif italic text-[#78965e]">ươm một mầm cây.</span></h2>
            <p className="mt-5 max-w-lg leading-8 text-[#788477]">Tham gia các hoạt động xanh trên Cỏ Mềm để tích lũy giọt nước. Dùng giọt nước chăm sóc cây của bạn và theo dõi từng giai đoạn trưởng thành.</p>
            <button onClick={() => user ? document.getElementById("trees")?.scrollIntoView({ behavior: "smooth" }) : setModal("register")} className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#244d36]">
              {user ? "Khám phá vườn cây" : "Tham gia hành trình"} <ArrowRight size={17} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { n: "+10", title: "Giọt nước", desc: "Khi đăng ký tài khoản", icon: <UserRound /> },
              { n: "+10", title: "Giọt nước", desc: "Khi đăng nhập mỗi ngày", icon: <Droplets /> },
              { n: "+5", title: "Giọt nước", desc: "Khi điểm danh hằng ngày", icon: <CheckCircle2 /> },
              { n: "+15", title: "Giọt nước", desc: "Khi chia sẻ hợp lệ", icon: <Heart /> },
            ].map((item) => (
              <div key={item.desc} className="rounded-3xl border border-[#e8eee3] bg-white p-6 shadow-[0_8px_30px_rgba(38,74,45,.04)]">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4e8] text-[#6d9254]">{item.icon}</span>
                <p className="mt-5 text-3xl font-bold text-[#547b43]">{item.n}</p>
                <p className="mt-1 font-semibold">{item.title}</p>
                <p className="mt-2 text-xs leading-5 text-[#899487]">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="md:col-span-2 rounded-[28px] border border-[#dfe9d8] bg-white p-6 shadow-[0_8px_30px_rgba(38,74,45,.05)] sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#6d9254]">
                  <Droplets size={28} />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-[.18em] text-[#78965e]">ĐIỂM DANH MỖI NGÀY</p>
                  <h3 className="mt-1 text-xl font-semibold">Nhận 5 giọt nước miễn phí</h3>
                  <p className="mt-2 text-sm leading-6 text-[#899487]">
                    Điểm danh mỗi ngày để tích lũy giọt nước và chăm sóc khu vườn của bạn.
                  </p>
                  {user && (
                    <p className="mt-2 text-sm font-medium text-[#547b43]">
                      Số dư hiện tại: {user.waterBalance} giọt nước
                    </p>
                  )}
                </div>
              </div>

              {user ? (
                <button
                  onClick={handleCheckIn}
                  disabled={checkedIn || checkInLoading || !checkInReady}
                  className="shrink-0 rounded-full bg-[#315d3e] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#244d36] disabled:cursor-not-allowed disabled:bg-[#aab9a3]"
                >
                  {checkInLoading
                    ? "Đang nhận thưởng..."
                    : checkedIn
                      ? "✓ Đã điểm danh hôm nay"
                      : checkInReady
                        ? "Điểm danh +5 giọt"
                        : "Đang tải trạng thái..."}
                </button>
              ) : (
                <button
                  onClick={() => { setModal("login"); setMessage(""); }}
                  className="shrink-0 rounded-full bg-[#315d3e] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#244d36]"
                >
                  Đăng nhập để điểm danh
                </button>
              )}
            </div>

            {checkInMessage && (
              <p className={`mt-5 rounded-xl px-4 py-3 text-sm ${
                checkedIn ? "bg-[#edf6e9] text-[#416d3b]" : "bg-[#f5f7f1] text-[#63745e]"
              }`}>
                {checkInMessage}
              </p>
            )}
          </div>

          <div className="mt-5 rounded-[28px] border border-[#dfe9d8] bg-white p-6 shadow-[0_8px_30px_rgba(38,74,45,.05)] sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#6d9254]">
                  <Share2 size={27} />
                </span>
                <div>
                  <p className="text-xs font-bold tracking-[.18em] text-[#78965e]">LAN TỎA HÀNH TRÌNH XANH</p>
                  <h3 className="mt-1 text-xl font-semibold">Chia sẻ bài viết Cỏ Mềm</h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-[#899487]">
                    Chia sẻ thông điệp sống xanh đến bạn bè và cộng đồng. Hoàn thành nhiệm vụ để nhận 15 giọt nước.
                  </p>
                  {user && (
                    <p className="mt-2 text-sm font-medium text-[#547b43]">
                      Số dư hiện tại: {user.waterBalance} giọt nước
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-2 sm:min-w-[190px]">
                {user ? (
                  <>
                    <button
                      onClick={openSharePost}
                      disabled={shareRewarded}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#315d3e] px-6 py-3 text-sm font-semibold text-[#315d3e] transition hover:bg-[#edf4e8] disabled:opacity-50"
                    >
                      <Share2 size={16} /> Mở Facebook chia sẻ
                    </button>
                    <button
                      onClick={confirmShareReward}
                      disabled={shareRewarded || shareLoading}
                      className="rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#244d36] disabled:cursor-not-allowed disabled:bg-[#aab9a3]"
                    >
                      {shareLoading ? "Đang xác nhận..." : shareRewarded ? "✓ Đã nhận thưởng" : "Tôi đã chia sẻ – nhận 15 giọt"}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => { setModal("login"); setMessage(""); }}
                    className="rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#244d36]"
                  >
                    Đăng nhập để tham gia
                  </button>
                )}
              </div>
            </div>

            {shareMessage && (
              <p className="mt-5 rounded-xl bg-[#edf6e9] px-4 py-3 text-sm text-[#416d3b]">
                {shareMessage}
              </p>
            )}
            <p className="mt-4 text-xs leading-5 text-[#9aa596]">
              Lưu ý: hệ thống ghi nhận khi bạn xác nhận hoàn thành; website không thể tự kiểm chứng bài đăng Facebook của bạn.
            </p>
          </div>
        </div>
      </section>


      <section id="trees" className="bg-[#edf3e8]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">KHU VƯỜN CỦA BẠN</p>
            <h2 className="mt-4 text-3xl font-semibold sm:text-4xl">Một mầm cây,<br />một câu chuyện xanh.</h2>
            <p className="mt-5 max-w-lg leading-8 text-[#718071]">Mỗi cây có mã riêng và hành trình phát triển riêng. Bạn có thể theo dõi tiến trình, đặt tên cho cây và cùng bạn bè chăm sóc những mầm xanh.</p>
            <div className="mt-7 space-y-3 text-sm text-[#526b50]">
              <p className="flex items-center gap-2"><CheckCircle2 size={17} /> Giai đoạn 1: Gieo hạt – 0 đến 49 giọt</p>
              <p className="flex items-center gap-2"><CheckCircle2 size={17} /> Giai đoạn 2: Cây con – 50 đến 149 giọt</p>
              <p className="flex items-center gap-2"><CheckCircle2 size={17} /> Giai đoạn 3: Phát triển – 150 đến 299 giọt</p>
              <p className="flex items-center gap-2"><CheckCircle2 size={17} /> Hoàn thành – từ 300 giọt</p>
            </div>
            <a href={user ? "/trong-cay" : "#"} onClick={(e) => { if (!user) { e.preventDefault(); setModal("register"); } }} className="mt-8 inline-flex rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#244d36]">
              Bắt đầu trồng cây
            </a>
          </div>
          <div className="rounded-[32px] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#315d3e]">Khu vườn của bạn</p>
                <p className="mt-1 text-xs text-[#899487]">
                  {user ? `${myTrees.length} cây đã tạo` : "Đăng nhập để xem cây của bạn"}
                </p>
              </div>
              <TreePine size={30} className="text-[#719451]" />
            </div>

            {!user ? (
              <div className="py-12 text-center">
                <TreePine size={64} className="mx-auto text-[#b5c9a5]" />
                <p className="mt-4 font-semibold">Khu vườn xanh đang chờ bạn</p>
                <p className="mt-2 text-sm text-[#899487]">Đăng nhập để xem và chăm sóc cây của mình.</p>
                <button onClick={() => setModal("login")} className="mt-5 rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">
                  Đăng nhập
                </button>
              </div>
            ) : treesLoading ? (
              <p className="py-12 text-center text-sm text-[#899487]">Đang tải khu vườn...</p>
            ) : myTrees.length === 0 ? (
              <div className="py-12 text-center">
                <TreePine size={64} className="mx-auto text-[#b5c9a5]" />
                <p className="mt-4 font-semibold">Bạn chưa có cây nào</p>
                <p className="mt-2 text-sm text-[#899487]">Hãy trồng cây đầu tiên để bắt đầu hành trình xanh.</p>
                <a href="/trong-cay" className="mt-5 inline-flex rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">
                  Trồng cây ngay
                </a>
              </div>
            ) : (
              <>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {myTrees.slice(0, 4).map((tree) => {
                    const progress = Math.min(100, Math.round((tree.waterDrops / 300) * 100));
                    const stageName =
                      tree.stage === "COMPLETE" ? "Hoàn thành" :
                      tree.stage === "GROWING" ? "Đang phát triển" :
                      tree.stage === "SAPLING" ? "Cây con" : "Gieo hạt";

                    return (
                      <div key={tree.id} className="rounded-2xl border border-[#e7eee1] bg-[#fbfcf8] p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#eaf2e5] text-[#638451]">
                            <TreePine size={34} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{tree.name}</p>
                            <p className="mt-1 text-xs text-[#899487]">{tree.treeCode}</p>
                          </div>
                        </div>
                        <div className="mt-4 flex justify-between text-xs">
                          <span className="font-medium text-[#638451]">{stageName}</span>
                          <span className="text-[#718071]">{tree.waterDrops}/300 giọt</span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e6ecdf]">
                          <div className="h-full rounded-full bg-[#719451]" style={{ width: `${progress}%` }} />
                        </div>
                        <p className="mt-2 text-right text-xs text-[#899487]">{progress}%</p>

                        {!tree.isCompleted && tree.waterDrops < 300 && (
                          <div className="mt-4 border-t border-[#e7eee1] pt-4">
                            <button
                              type="button"
                              onClick={() => {
                                if (!user) {
                                  setModal("login");
                                  return;
                                }
                                setWateringTreeId(wateringTreeId === tree.id ? null : tree.id);
                                setWateringMessage("");
                                setWateringAmount(5);
                              }}
                              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#315d3e] px-4 py-3 text-sm font-semibold text-white hover:bg-[#244d36]"
                            >
                              🌱 Bé Cỏ tưới cây
                            </button>

                            {wateringTreeId === tree.id && (
                              <div className="mt-4 rounded-2xl bg-[#edf3e8] p-4">
                                <p className="text-sm font-semibold text-[#315d3e]">Chọn số giọt nước muốn tưới</p>
                                <p className="mt-1 text-xs text-[#718071]">
                                  Số dư: {user?.waterBalance ?? 0} giọt
                                </p>

                                <div className="mt-3 grid grid-cols-4 gap-2">
                                  {[1, 5, 10, 20].map((amount) => (
                                    <button
                                      key={amount}
                                      type="button"
                                      onClick={() => setWateringAmount(amount)}
                                      className={`rounded-xl border px-2 py-2 text-sm font-semibold ${
                                        wateringAmount === amount
                                          ? "border-[#315d3e] bg-[#315d3e] text-white"
                                          : "border-[#d5e1ce] bg-white text-[#315d3e]"
                                      }`}
                                    >
                                      {amount}
                                    </button>
                                  ))}
                                </div>

                                <input
                                  type="number"
                                  min={1}
                                  max={100}
                                  value={wateringAmount}
                                  onChange={(e) => setWateringAmount(Number(e.target.value))}
                                  className="mt-3 w-full rounded-xl border border-[#d5e1ce] bg-white px-3 py-2 text-sm"
                                  aria-label="Số giọt nước"
                                />

                                <button
                                  type="button"
                                  disabled={wateringLoading || wateringAmount < 1 || wateringAmount > 100 || wateringAmount > (user?.waterBalance ?? 0)}
                                  onClick={() => handleWaterTree(tree.id)}
                                  className="mt-3 w-full rounded-full bg-[#315d3e] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                                >
                                  {wateringLoading ? "Đang tưới..." : "Xác nhận tưới"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setWateringTreeId(null)}
                                  className="mt-2 w-full rounded-full border border-[#cbd9c5] px-4 py-2 text-sm text-[#315d3e]"
                                >
                                  Đóng
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <a href="/cay-cua-toi" className="rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">
                    Xem tất cả cây
                  </a>
                  <a href="/trong-cay" className="rounded-full border border-[#cbd9c5] px-6 py-3 text-sm font-semibold text-[#315d3e]">
                    Trồng thêm cây
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <section id="community" className="bg-white px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">CỘNG ĐỒNG CỎ MỀM</p>
            <h2 className="mt-3 text-3xl font-semibold">Những mầm xanh đang lớn lên</h2>
            <p className="mt-3 text-sm text-[#899487]">Khám phá khu vườn công khai của mọi người và cùng lan tỏa hành động xanh.</p>
          </div>

          {communityLoading ? (
            <p className="py-12 text-center text-sm text-[#899487]">Đang tải dữ liệu cộng đồng...</p>
          ) : communityTrees.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#899487]">Chưa có cây công khai. Hãy là người đầu tiên trồng cây!</p>
          ) : (
            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {communityTrees.map((tree) => {
                const stageName =
                  tree.stage === "COMPLETE" ? "Hoàn thành" :
                  tree.stage === "GROWING" ? "Đang phát triển" :
                  tree.stage === "SAPLING" ? "Cây con" : "Gieo hạt";
                const isOtherUsersTree = Boolean(user && tree.owner.id !== user.id);
                const canWaterCommunityTree =
                  isOtherUsersTree && !tree.isCompleted && tree.waterDrops < 300;

                return (
                  <article key={tree.id} className="rounded-3xl border border-[#e7eee1] bg-[#fbfcf8] p-5">
                    <div className="flex items-center gap-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#eaf2e5]">
                        {tree.imageUrl ? (
                          <img
                            src={tree.imageUrl}
                            alt={tree.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#638451]">
                            <TreePine size={34} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold">{tree.name}</h3>
                        <p className="mt-1 text-xs text-[#899487]">Mã cây: {tree.treeCode}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-[#718071]">
                      <span>{tree.owner.fullName}</span>
                      <span>{tree.region === "NORTH" ? "Miền Bắc" : tree.region === "CENTRAL" ? "Miền Trung" : "Miền Nam"}</span>
                    </div>
                    <div className="mt-4 flex justify-between text-xs">
                      <span className="font-semibold text-[#638451]">{stageName}</span>
                      <span className="text-[#718071]">{tree.waterDrops}/300 giọt</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e6ecdf]">
                      <div className="h-full rounded-full bg-[#719451]" style={{ width: `${tree.progress}%` }} />
                    </div>
                    <p className="mt-2 text-right text-xs text-[#899487]">{tree.progress}% hoàn thành</p>
                    <p className="mt-3 border-t border-[#e7eee1] pt-3 text-xs text-[#899487]">Thành viên: {tree.owner.userCode}</p>

                    {!user ? (
                      <button
                        type="button"
                        onClick={() => setModal("login")}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#315d3e] px-4 py-3 text-sm font-semibold text-white hover:bg-[#244d36]"
                      >
                        <Droplets size={17} /> Đăng nhập để tưới cây
                      </button>
                    ) : canWaterCommunityTree ? (
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() => {
                            setWateringTreeId(wateringTreeId === tree.id ? null : tree.id);
                            setWateringAmount(5);
                            setWateringMessage("");
                          }}
                          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#315d3e] px-4 py-3 text-sm font-semibold text-white hover:bg-[#244d36]"
                        >
                          <Droplets size={17} /> Tưới cây này · 5 giọt
                        </button>

                        {wateringTreeId === tree.id && (
                          <div className="mt-3 rounded-2xl bg-[#edf3e8] p-4">
                            <p className="font-semibold text-sm text-[#315d3e]">
                              Tưới cây của {tree.owner.fullName}
                            </p>
                            <p className="mt-2 text-sm text-[#718071]">
                              Bạn sẽ sử dụng 5 giọt nước.
                            </p>
                            <p className="mt-1 text-xs text-[#718071]">
                              Số dư hiện tại: {user.waterBalance} giọt
                            </p>
                            <button
                              type="button"
                              disabled={wateringLoading || user.waterBalance < 5}
                              onClick={() => handleWaterTree(tree.id)}
                              className="mt-3 w-full rounded-full bg-[#315d3e] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                            >
                              {wateringLoading ? "Đang tưới..." : "Xác nhận tưới 5 giọt"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setWateringTreeId(null);
                                setWateringMessage("");
                              }}
                              className="mt-2 w-full rounded-full border border-[#cbd9c5] px-4 py-2 text-sm text-[#315d3e]"
                            >
                              Đóng
                            </button>
                          </div>
                        )}
                        {wateringMessage && wateringTreeId === tree.id && (
                          <p className="mt-2 text-center text-xs text-[#547b43]">
                            {wateringMessage}
                          </p>
                        )}
                      </div>
                    ) : tree.isCompleted || tree.waterDrops >= 300 ? (
                      <p className="mt-4 rounded-full bg-[#edf3e8] px-4 py-3 text-center text-sm text-[#638451]">
                        <CheckCircle2 className="mr-1 inline" size={16} />
                        Cây đã hoàn thành
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section id="leaderboard" className="bg-[#edf3e8] px-5 py-16">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">VINH DANH THÀNH VIÊN</p>
            <h2 className="mt-3 text-3xl font-semibold">Bảng xếp hạng sống xanh</h2>
            <p className="mt-3 text-sm text-[#899487]">Thành viên được xếp hạng theo tổng số giọt nước tích lũy.</p>
          </div>

          <div className="mt-8 overflow-hidden rounded-3xl border border-[#e1e9da] bg-white">
            {communityLoading ? (
              <p className="p-8 text-center text-sm text-[#899487]">Đang tải bảng xếp hạng...</p>
            ) : leaderboard.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#899487]">Chưa có dữ liệu xếp hạng.</p>
            ) : (
              <div>
                {leaderboard.map((member) => (
                  <div key={member.id} className="flex items-center gap-4 border-b border-[#edf1e9] px-5 py-4 last:border-0">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${
                      member.rank === 1 ? "bg-[#f8edc9] text-[#9b7626]" :
                      member.rank === 2 ? "bg-[#edf0f0] text-[#657477]" :
                      member.rank === 3 ? "bg-[#f5e4d7] text-[#9b6845]" :
                      "bg-[#edf3e8] text-[#638451]"
                    }`}>
                      {member.rank}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[#315d3e]">{member.fullName}</p>
                      <p className="mt-1 text-xs text-[#899487]">{member.userCode}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-bold text-[#638451]">{member.totalWaterEarned.toLocaleString("vi-VN")}</p>
                      <p className="text-xs text-[#899487]">giọt nước</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <ProductShowcase />

      <section className="border-y border-[#e8eee3] bg-white px-5 py-14">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">KHÁM PHÁ CỎ MỀM</p>
            <h2 className="mt-3 text-3xl font-semibold">Chọn điều lành cho mỗi ngày</h2>
            <p className="mt-3 text-sm leading-7 text-[#899487]">Bắt đầu từ những lựa chọn nhỏ, chăm sóc bản thân và cùng lan tỏa lối sống xanh.</p>
          </div>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            <a href="#products" className="group overflow-hidden rounded-[28px] bg-[#f1f5eb] transition hover:-translate-y-1">
              <div className="h-48 overflow-hidden">
                <img src="https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=900&q=85" alt="Sản phẩm chăm sóc da" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="p-6"><p className="text-xs font-bold tracking-widest text-[#78965e]">CHĂM SÓC BẢN THÂN</p><h3 className="mt-2 text-xl font-semibold">Dịu lành từ thiên nhiên</h3><p className="mt-2 text-sm text-[#899487]">Khám phá các danh mục sản phẩm của Cỏ Mềm.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#547b43]">Khám phá <ArrowRight size={16}/></span></div>
            </a>
            <a href="#campaign" className="group overflow-hidden rounded-[28px] bg-[#f1f5eb] transition hover:-translate-y-1">
              <div className="h-48 overflow-hidden">
                <img src="https://images.unsplash.com/photo-1448375240586-882707db888b?w=900&q=85" alt="Khu rừng xanh" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="p-6"><p className="text-xs font-bold tracking-widest text-[#78965e]">CHƯƠNG TRÌNH XANH</p><h3 className="mt-2 text-xl font-semibold">Góp giọt nước, gieo mầm xanh</h3><p className="mt-2 text-sm text-[#899487]">Tích lũy giọt nước qua các hoạt động trên nền tảng.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#547b43]">Tìm hiểu <ArrowRight size={16}/></span></div>
            </a>
            <a href="/trong-cay" className="group overflow-hidden rounded-[28px] bg-[#f1f5eb] transition hover:-translate-y-1">
              <div className="h-48 overflow-hidden">
                <img src="https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=900&q=85" alt="Chăm sóc cây xanh" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="p-6"><p className="text-xs font-bold tracking-widest text-[#78965e]">KHU VƯỜN CỦA BẠN</p><h3 className="mt-2 text-xl font-semibold">Bắt đầu trồng cây</h3><p className="mt-2 text-sm text-[#899487]">Tạo cây riêng và theo dõi tiến trình phát triển.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#547b43]">Tạo cây <ArrowRight size={16}/></span></div>
            </a>
          </div>
        </div>
      </section>

      <section id="stories" className="mx-auto max-w-7xl px-5 py-20">
        <div className="grid gap-10 md:grid-cols-[.9fr_1.1fr] md:items-center">
          <div>
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">SỐNG XANH MỖI NGÀY</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">Sống lành hơn từ những điều giản dị.</h2>
            <p className="mt-5 leading-8 text-[#788477]">Một lựa chọn thân thiện với môi trường, một lần chăm sóc cây hay một hành động sẻ chia đều có thể góp phần tạo nên thay đổi tích cực.</p>
            <a href="#campaign" className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#cbd9c5] px-6 py-3 text-sm font-semibold text-[#315d3e] hover:bg-[#f3f7ef]">Khám phá hành trình xanh <ArrowRight size={16}/></a>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="overflow-hidden rounded-[28px] bg-[#edf3e8]">
              <img src="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=800&q=85" alt="Thiên nhiên xanh" className="h-64 w-full object-cover"/>
              <div className="p-5"><p className="font-semibold">Gần gũi thiên nhiên</p><p className="mt-2 text-sm text-[#899487]">Trân trọng những giá trị tự nhiên quanh ta.</p></div>
            </div>
            <div className="mt-10 overflow-hidden rounded-[28px] bg-[#edf3e8]">
              <img src="https://images.unsplash.com/photo-1497250681960-ef046c08a56e?w=800&q=85" alt="Cây xanh trong nhà" className="h-64 w-full object-cover"/>
              <div className="p-5"><p className="font-semibold">Nuôi dưỡng mầm xanh</p><p className="mt-2 text-sm text-[#899487]">Kiên trì với những hành động nhỏ mỗi ngày.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#edf3e8] px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 md:grid-cols-3">
            <div><BookOpen className="text-[#719451]" size={27}/><h3 className="mt-4 font-semibold">Kiến thức sống xanh</h3><p className="mt-2 text-sm leading-6 text-[#788477]">Tìm hiểu những thói quen tích cực và cách chăm sóc môi trường sống.</p></div>
            <div><TreePine className="text-[#719451]" size={27}/><h3 className="mt-4 font-semibold">Theo dõi hành trình cây</h3><p className="mt-2 text-sm leading-6 text-[#788477]">Quản lý cây của bạn, xem mã cây và tiến độ tích lũy giọt nước.</p><a href="/cay-cua-toi" className="mt-3 inline-block text-sm font-semibold text-[#547b43]">Xem cây của tôi →</a></div>
            <div><Heart className="text-[#719451]" size={27}/><h3 className="mt-4 font-semibold">Lan tỏa cùng cộng đồng</h3><p className="mt-2 text-sm leading-6 text-[#788477]">Rủ bạn bè tham gia và cùng nhau xây dựng thói quen sống xanh.</p><a href="/tuoi-cay" className="mt-3 inline-block text-sm font-semibold text-[#547b43]">Chăm sóc cây →</a></div>
          </div>
        </div>
      </section>


      {/* CAM KẾT THƯƠNG HIỆU */}
      <section className="border-y border-[#e8eee3] bg-white px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">GIÁ TRỊ CỎ MỀM</p>
            <h2 className="mt-3 text-3xl font-semibold">Chăm sóc hôm nay, vun trồng ngày mai</h2>
            <p className="mt-4 text-sm leading-7 text-[#899487]">Cỏ Mềm kết nối trải nghiệm chăm sóc bản thân với những hành động tích cực dành cho thiên nhiên và cộng đồng.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-3xl bg-[#f5f7f1] p-6">
              <Leaf className="text-[#719451]" size={30}/>
              <h3 className="mt-5 font-semibold">Lựa chọn xanh</h3>
              <p className="mt-2 text-sm leading-6 text-[#899487]">Khám phá các danh mục sản phẩm và lựa chọn phù hợp với nhu cầu.</p>
            </div>
            <div className="rounded-3xl bg-[#f5f7f1] p-6">
              <Heart className="text-[#719451]" size={30}/>
              <h3 className="mt-5 font-semibold">Sống tử tế</h3>
              <p className="mt-2 text-sm leading-6 text-[#899487]">Khuyến khích những thói quen tích cực trong cuộc sống hằng ngày.</p>
            </div>
            <div className="rounded-3xl bg-[#f5f7f1] p-6">
              <TreePine className="text-[#719451]" size={30}/>
              <h3 className="mt-5 font-semibold">Nuôi dưỡng cây</h3>
              <p className="mt-2 text-sm leading-6 text-[#899487]">Theo dõi hành trình phát triển của cây thông qua giọt nước.</p>
            </div>
            <div className="rounded-3xl bg-[#f5f7f1] p-6">
              <Heart className="text-[#719451]" size={30}/>
              <h3 className="mt-5 font-semibold">Gắn kết cộng đồng</h3>
              <p className="mt-2 text-sm leading-6 text-[#899487]">Cùng bạn bè tham gia và lan tỏa những hành động có ích.</p>
            </div>
          </div>
        </div>
      </section>

      {/* HƯỚNG DẪN THAM GIA */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="grid gap-10 md:grid-cols-[.8fr_1.2fr] md:items-center">
          <div>
            <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">BẮT ĐẦU THẬT DỄ DÀNG</p>
            <h2 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">Ba bước để bắt đầu hành trình xanh</h2>
            <p className="mt-5 text-sm leading-7 text-[#899487]">Tạo tài khoản, tích lũy giọt nước và dùng chúng để chăm sóc khu vườn của riêng bạn.</p>
            <a href="/trong-cay" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#244d36]">Bắt đầu ngay <ArrowRight size={17}/></a>
          </div>
          <div className="space-y-4">
            <div className="flex gap-5 rounded-3xl border border-[#e8eee3] bg-white p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#edf4e8] text-lg font-bold text-[#63884d]">01</span>
              <div><h3 className="font-semibold">Tạo tài khoản thành viên</h3><p className="mt-2 text-sm leading-6 text-[#899487]">Đăng ký để bắt đầu sử dụng các tiện ích và nhận thưởng đăng ký theo chính sách hiện hành.</p></div>
            </div>
            <div className="flex gap-5 rounded-3xl border border-[#e8eee3] bg-white p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#edf4e8] text-lg font-bold text-[#63884d]">02</span>
              <div><h3 className="font-semibold">Tích lũy giọt nước</h3><p className="mt-2 text-sm leading-6 text-[#899487]">Tham gia điểm danh và các hoạt động hợp lệ để tăng số dư giọt nước.</p></div>
            </div>
            <div className="flex gap-5 rounded-3xl border border-[#e8eee3] bg-white p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#edf4e8] text-lg font-bold text-[#63884d]">03</span>
              <div><h3 className="font-semibold">Tạo cây và chăm sóc</h3><p className="mt-2 text-sm leading-6 text-[#899487]">Đặt tên cho cây, chọn khu vực và dùng giọt nước để theo dõi quá trình phát triển.</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* CỘNG ĐỒNG */}
      <section id="community-preview" className="bg-[#f2f6ee] px-5 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">CỘNG ĐỒNG CỎ MỀM</p>
              <h2 className="mt-3 text-3xl font-semibold">Mỗi người góp một mầm xanh</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-[#899487]">Không gian kết nối những thành viên cùng tham gia hành trình chăm sóc cây và lan tỏa lối sống xanh.</p>
            </div>
            <a href="/cay-cua-toi" className="inline-flex items-center gap-2 text-sm font-semibold text-[#547b43]">Khu vườn của tôi <ArrowRight size={16}/></a>
          </div>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            <div className="rounded-3xl bg-white p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#719451]"><TreePine size={25}/></div>
              <h3 className="mt-5 font-semibold">Vườn cây thành viên</h3>
              <p className="mt-2 text-sm leading-6 text-[#899487]">Theo dõi những cây bạn đã tạo và tiến trình chăm sóc của từng cây.</p>
              <a href="/cay-cua-toi" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#547b43]">Xem khu vườn <ArrowRight size={15}/></a>
            </div>
            <div className="rounded-3xl bg-white p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#719451]"><Droplets size={25}/></div>
              <h3 className="mt-5 font-semibold">Chăm sóc cây</h3>
              <p className="mt-2 text-sm leading-6 text-[#899487]">Sử dụng giọt nước để chăm sóc cây theo quy định của nền tảng.</p>
              <a href="/tuoi-cay" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#547b43]">Tưới cây <ArrowRight size={15}/></a>
            </div>
            <div className="rounded-3xl bg-white p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#719451]"><Star size={25}/></div>
              <h3 className="mt-5 font-semibold">Bảng xếp hạng</h3>
              <p className="mt-2 text-sm leading-6 text-[#899487]">Khu vực vinh danh thành viên đóng góp sẽ hiển thị khi dữ liệu cộng đồng được kết nối.</p>
              <span className="mt-5 inline-flex rounded-full bg-[#f2f6ee] px-3 py-2 text-xs font-medium text-[#71866a]">Đang chờ dữ liệu cộng đồng</span>
            </div>
          </div>
        </div>
      </section>

      {/* CÂU HỎI THƯỜNG GẶP */}
      <section className="mx-auto max-w-4xl px-5 py-20">
        <div className="text-center">
          <p className="text-xs font-bold tracking-[.22em] text-[#78965e]">HỖ TRỢ THÀNH VIÊN</p>
          <h2 className="mt-3 text-3xl font-semibold">Câu hỏi thường gặp</h2>
          <p className="mt-3 text-sm text-[#899487]">Một số thông tin giúp bạn bắt đầu sử dụng Cỏ Mềm.</p>
        </div>
        <div className="mt-9 space-y-3">
          <details className="group rounded-2xl border border-[#e8eee3] bg-white p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">Làm thế nào để nhận giọt nước?<span className="text-xl text-[#78965e]">+</span></summary>
            <p className="mt-4 text-sm leading-7 text-[#899487]">Bạn có thể nhận giọt nước từ các hoạt động được áp dụng trên nền tảng, như đăng ký, đăng nhập và điểm danh hằng ngày theo chính sách thưởng.</p>
          </details>
          <details className="group rounded-2xl border border-[#e8eee3] bg-white p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">Làm thế nào để tạo cây của riêng mình?<span className="text-xl text-[#78965e]">+</span></summary>
            <p className="mt-4 text-sm leading-7 text-[#899487]">Đăng nhập tài khoản, truy cập mục Trồng cây, đặt tên cho cây và chọn khu vực phù hợp.</p>
          </details>
          <details className="group rounded-2xl border border-[#e8eee3] bg-white p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">Giọt nước dùng để làm gì?<span className="text-xl text-[#78965e]">+</span></summary>
            <p className="mt-4 text-sm leading-7 text-[#899487]">Giọt nước là điểm thưởng trong nền tảng, được sử dụng để chăm sóc cây ảo theo các tính năng hiện có.</p>
          </details>
          <details className="group rounded-2xl border border-[#e8eee3] bg-white p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">Cây trên nền tảng có phải cây trồng thực tế không?<span className="text-xl text-[#78965e]">+</span></summary>
            <p className="mt-4 text-sm leading-7 text-[#899487]">Cây được tạo trong tài khoản hiện là cây ảo để theo dõi hành trình. Việc xác nhận trồng cây thực tế cần có thông tin và xác nhận từ đơn vị triển khai.</p>
          </details>
        </div>
      </section>

      <section className="bg-[#315d3e] px-5 py-16 text-center text-white">
        <Leaf className="mx-auto" size={30} />
        <h2 className="mt-5 text-3xl font-semibold">Cùng Cỏ Mềm gieo điều tử tế</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-white/75">Một tài khoản nhỏ, một hành động xanh, một hành trình có thể tạo nên những thay đổi tích cực.</p>
        <button onClick={() => setModal(user ? null : "register")} className="mt-7 rounded-full bg-white px-7 py-3 text-sm font-semibold text-[#315d3e] hover:bg-[#edf3e8]">
          {user ? "Bạn đã là thành viên Cỏ Mềm" : "Tạo tài khoản miễn phí"}
        </button>
      </section>

      <footer className="bg-[#203b2b] px-5 py-10 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-xl font-bold"><Leaf /> Cỏ Mềm</div>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/60">Sống xanh mỗi ngày, cùng nhau nuôi dưỡng những điều tốt đẹp.</p>
          </div>
          <div><p className="font-semibold">Khám phá</p><div className="mt-4 space-y-3 text-sm text-white/60"><p><a href="#products">Sản phẩm</a></p><p><a href="#campaign">Chương trình xanh</a></p><p><a href="#trees">Vườn cây</a></p></div></div>
          <div><p className="font-semibold">Hỗ trợ</p><div className="mt-4 space-y-3 text-sm text-white/60"><p><a href="/tai-khoan" className="hover:text-white">Tài khoản của tôi</a></p><p><a href="#campaign" className="hover:text-white">Cách tích giọt nước</a></p><p><a href="/cay-cua-toi" className="hover:text-white">Quản lý cây</a></p><p><a href="/tuoi-cay" className="hover:text-white">Tưới cây</a></p></div></div>
          <div><p className="font-semibold">Kết nối với Cỏ Mềm</p><div className="mt-4 space-y-3 text-sm text-white/60"><p className="flex items-center gap-2"><Mail size={15}/> Thông tin hỗ trợ sẽ được cập nhật</p><p className="flex items-center gap-2"><MapPin size={15}/> Việt Nam</p><p className="mt-4 text-xs">Cùng lan tỏa lối sống xanh và có trách nhiệm.</p></div></div>
          <div><p className="font-semibold">Cam kết xanh</p><p className="mt-4 text-sm leading-6 text-white/60">Lan tỏa lối sống có trách nhiệm với thiên nhiên và cộng đồng.</p></div>
        </div>
        <div className="mx-auto mt-9 max-w-7xl border-t border-white/10 pt-5 text-xs text-white/40">© 2026 Cỏ Mềm. All rights reserved.</div>
      </footer>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#10251a]/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className="relative my-auto w-full max-w-md rounded-[28px] bg-white p-7 shadow-2xl sm:p-9">
            <button onClick={() => setModal(null)} aria-label="Đóng" className="absolute right-5 top-5 rounded-full p-2 text-[#829080] hover:bg-[#f0f4ed]"><X size={19} /></button>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#edf4e8] text-[#63884d]"><Leaf size={28} /></div>
            <h2 className="mt-5 text-center text-2xl font-semibold">{modal === "register" ? "Tạo tài khoản Cỏ Mềm" : "Chào mừng bạn trở lại"}</h2>
            <p className="mt-2 text-center text-sm text-[#899487]">{modal === "register" ? "Tham gia hành trình xanh và nhận 10 giọt nước đầu tiên." : "Đăng nhập để tiếp tục chăm sóc khu vườn của bạn."}</p>

            <a href="/api/auth/google" className="mt-7 flex w-full items-center justify-center gap-3 rounded-full border border-[#dfe6da] bg-white py-3.5 text-sm font-semibold text-[#344536] transition hover:bg-[#f6f8f3]">
              <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.8 6.1C12.3 13.6 17.7 9.5 24 9.5Z" transform="translate(0 5)"/>
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.4-4.5 7.1l7.3 5.7c4.3-4 6.9-9.9 6.9-17.3Z"/>
                <path fill="#FBBC05" d="M10.4 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.7l7.8-6.1Z" transform="translate(1)"/>
                <path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.4l-7.3-5.7c-2 1.3-4.6 2.1-7.9 2.1-6.3 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.5 43.6 14.6 48 24 48Z" transform="translate(0 -3)"/>
              </svg>
              Tiếp tục với Google
            </a>
            <div className="my-5 flex items-center gap-3 text-xs text-[#a0aa9b]">
              <span className="h-px flex-1 bg-[#e8eee3]" />
              HOẶC SỬ DỤNG EMAIL
              <span className="h-px flex-1 bg-[#e8eee3]" />
            </div>

            <form onSubmit={submitAuth} className="space-y-4">
              {modal === "register" && (
                <>
                  <label className="block text-sm font-medium">Họ và tên
                    <input required minLength={2} maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Nhập họ và tên" className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none transition focus:border-[#789b60] focus:ring-2 focus:ring-[#789b60]/15" />
                  </label>
                  <label className="block text-sm font-medium">Số điện thoại (không bắt buộc)
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Nhập số điện thoại" className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none focus:border-[#789b60]" />
                  </label>
                </>
              )}
              <label className="block text-sm font-medium">Email
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none focus:border-[#789b60]" />
              </label>
              <label className="block text-sm font-medium">Mật khẩu
                <input required type="password" minLength={modal === "register" ? 8 : 1} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={modal === "register" ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"} className="mt-2 w-full rounded-xl border border-[#e1e8dc] px-4 py-3 outline-none focus:border-[#789b60]" />
              </label>

              {message && <p className={`rounded-xl px-4 py-3 text-sm ${message.includes("thành công") || message.includes("nhận được") ? "bg-[#edf6e9] text-[#416d3b]" : "bg-red-50 text-red-600"}`}>{message}</p>}

              <button disabled={loading} type="submit" className="flex w-full items-center justify-center gap-2 rounded-full bg-[#315d3e] py-3.5 font-semibold text-white transition hover:bg-[#244d36] disabled:cursor-not-allowed disabled:opacity-60">
                {loading ? "Đang xử lý..." : modal === "register" ? "Đăng ký và nhận 10 giọt nước" : "Đăng nhập"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#899487]">
              {modal === "register" ? "Bạn đã có tài khoản?" : "Bạn chưa có tài khoản?"}{" "}
              <button onClick={() => { setModal(modal === "register" ? "login" : "register"); setMessage(""); }} className="font-semibold text-[#63884d] hover:underline">
                {modal === "register" ? "Đăng nhập" : "Đăng ký"}
              </button>
            </p>
            <p className="mt-4 flex items-center justify-center gap-1 text-[11px] text-[#9aa596]"><ShieldCheck size={13} /> Thông tin tài khoản được bảo vệ</p>
          </div>
        </div>
      )}


      <div className="pet-walker">
        {petOpen && (
          <div className="pet-popup absolute bottom-28 left-1/2 w-72 -translate-x-1/2 rounded-3xl border border-[#dce9d2] bg-white p-4 shadow-2xl">
            <button onClick={() => setPetOpen(false)} className="absolute right-3 top-2 text-xl text-gray-400">×</button>
            <p className="font-bold text-[#315d3e]">🌱 Bé Cỏ Mềm</p>
            <p className="mt-1 text-xs text-[#82917d]">Mình đang đi dạo, bạn chăm sóc mình nhé!</p>
            <div className="mt-3 space-y-2 text-sm text-[#536b50]">
              <p>🥰 Hạnh phúc: {petData?.pet?.happiness ?? 70}%</p>
              <p>⚡ Năng lượng: {petData?.pet?.energy ?? 70}%</p>
              <p>🌳 Trưởng thành: {Math.min(100, (petData?.pet?.growth ?? 0) * 10)}%</p>
              <p>💧 Số dư: {user?.waterBalance ?? 0} giọt nước</p>
              <p>💚 Đã chăm sóc: {petData?.pet?.careCount ?? 0} lần</p>
            </div>
            <div className="mt-4 rounded-2xl bg-[#edf5e8] p-3">
              <p className="text-sm font-semibold text-[#315d3e]">🌳 Bé Cỏ muốn chăm sóc khu vườn của bạn!</p>
              <p className="mt-1 text-xs text-[#718071]">Chọn một cây để Bé Cỏ giúp bạn tưới. Giọt nước sẽ được trừ từ ví và cộng trực tiếp vào cây.</p>
            </div>
            <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
              {myTrees.length === 0 ? (
                <a href="/trong-cay" className="block rounded-xl bg-[#315d3e] px-3 py-3 text-center text-sm font-semibold text-white">
                  Trồng cây đầu tiên 🌱
                </a>
              ) : myTrees.filter(tree => !tree.isCompleted && tree.waterDrops < 300).length === 0 ? (
                <p className="rounded-xl bg-[#f5f7f1] p-3 text-center text-xs text-[#718071]">Tất cả cây đã trưởng thành. Bé Cỏ vui quá! 🎉</p>
              ) : (
                myTrees.filter(tree => !tree.isCompleted && tree.waterDrops < 300).map(tree => (
                  <button
                    key={tree.id}
                    type="button"
                    onClick={() => {
                      setWateringTreeId(tree.id);
                      setWateringAmount(5);
                      setWateringMessage("");
                      setPetOpen(false);
                      document.getElementById("trees")?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-[#dce8d4] bg-white px-3 py-3 text-left text-sm hover:bg-[#f3f8ef]"
                  >
                    <span><span className="mr-2">🌳</span><strong className="text-[#315d3e]">{tree.name}</strong><span className="mt-1 block text-xs text-[#899487]">{tree.waterDrops}/300 giọt nước</span></span>
                    <span className="text-xs font-bold text-[#527d43]">Chọn cây →</span>
                  </button>
                ))
              )}
            </div>
            {petMessage && <p className="mt-2 text-center text-xs text-[#527d43]">{petMessage}</p>}
          </div>
        )}
        <button
          onClick={() => setPetOpen(v => !v)}
          aria-label="Mở Bé Cỏ Mềm"
          title="Bấm để chăm sóc Bé Cỏ"
          className="pet-walker-button relative flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[#eaf5df] shadow-lg"
        >
          <span className="pet-walker-leaves text-4xl">🌿</span>
          <span className="pet-walker-body -mt-1 text-5xl">🌱</span>
          <span className="absolute -right-1 top-2 text-xl">✨</span>
          <span className="absolute -bottom-2 rounded-full bg-white px-2 py-1 text-[10px] font-bold text-[#315d3e] shadow">Bé Cỏ</span>
        </button>
      </div>

      {user && (
        <div className="fixed bottom-5 right-5 z-20 flex items-center gap-3 rounded-2xl border border-[#e4ebdf] bg-white px-4 py-3 shadow-lg">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edf4e8] text-[#63884d]"><Droplets size={19} /></span>
          <div><p className="text-xs text-[#899487]">Số dư giọt nước</p><p className="font-bold text-[#315d3e]">{user.waterBalance} giọt</p></div>
        </div>
      )}
    </main>
  );
}
