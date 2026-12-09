"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Leaf, Droplets, TreePine, ArrowLeft, LoaderCircle,
  RefreshCw, CheckCircle2
} from "lucide-react";

type Tree = {
  id: string;
  treeCode: string;
  name: string;
  region: string;
  type: string;
  stage: string;
  waterDrops: number;
  isCompleted: boolean;
  owner?: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    userCode: string;
  };
};

type FriendTree = Tree & {
  owner: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    userCode: string;
  };
};

type Account = {
  waterBalance: number;
};

const regionNames: Record<string, string> = {
  NORTH: "Miền Bắc",
  CENTRAL: "Miền Trung",
  SOUTH: "Miền Nam",
};

export default function WaterTreePage() {
  const [trees, setTrees] = useState<Tree[]>([]);
  const [friendTrees, setFriendTrees] = useState<FriendTree[]>([]);
  const [targetGroup, setTargetGroup] = useState<"mine" | "friends">("mine");
  const [balance, setBalance] = useState(0);
  const [treeId, setTreeId] = useState("");
  const amount = 5;
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  async function loadData() {
    setLoading(true);
    setNotice("");

    try {
      const [treeResponse, accountResponse, friendResponse] = await Promise.all([
        fetch("/api/trees", { cache: "no-store" }),
        fetch("/api/account/summary", { cache: "no-store" }),
        fetch("/api/trees/friends", { cache: "no-store" }),
      ]);

      if (treeResponse.status === 401 || accountResponse.status === 401 || friendResponse.status === 401) {
        window.location.href = "/";
        return;
      }

      const treeData = await treeResponse.json();
      const accountData = await accountResponse.json();
      const friendData = await friendResponse.json();

      if (!treeResponse.ok || !treeData.success || !accountResponse.ok || !accountData.success || !friendResponse.ok || !friendData.success) {
        setNotice("Không thể tải dữ liệu khu vườn hoặc ví nước.");
        return;
      }

      const availableTrees = (treeData.trees as Tree[]).filter(
        (tree) => !tree.isCompleted && tree.waterDrops < 300
      );

      const availableFriendTrees = (friendData.trees as FriendTree[]).filter(
        (tree) => !tree.isCompleted && tree.waterDrops < 300
      );

      setTrees(availableTrees);
      setFriendTrees(availableFriendTrees);
      setBalance(accountData.user.waterBalance);
      setTreeId((current) =>
        [...availableTrees, ...availableFriendTrees].some((tree) => tree.id === current)
          ? current
          : availableTrees[0]?.id || availableFriendTrees[0]?.id || ""
      );
    } catch {
      setNotice("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function waterTree(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!treeId || submitting) return;

    if (amount > balance) {
      setNotice("Số dư giọt nước không đủ.");
      return;
    }

    setSubmitting(true);
    setNotice("");
    setSuccess(false);

    try {
      const response = await fetch("/api/trees/water", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          treeId,
          amount,
          message,
          idempotencyKey: crypto.randomUUID(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setNotice(result.message || "Tưới cây thất bại.");
        return;
      }

      setBalance(result.waterBalance);
      const updateTree = <T extends Tree>(tree: T): T =>
        (tree.id === treeId
          ? {
              ...tree,
              waterDrops: result.tree.waterDrops,
              stage: result.tree.stage,
              isCompleted: result.tree.isCompleted,
            }
          : tree) as T;

      setTrees((current) => current.map(updateTree).filter((tree) => !tree.isCompleted));
      setFriendTrees((current) => current.map(updateTree).filter((tree) => !tree.isCompleted));

      setMessage("");
      setSuccess(true);
      setNotice(result.message);
    } catch {
      setNotice("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedTree = [...trees, ...friendTrees].find((tree) => tree.id === treeId);
  const visibleTrees = targetGroup === "mine" ? trees : friendTrees;

  return (
    <main className="min-h-screen bg-[#f7f9f4] text-[#203b2b]">
      <header className="border-b border-[#e6ecdf] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold"><Leaf className="text-[#638451]" /> Cỏ Mềm</Link>
          <Link href="/cay-cua-toi" className="flex items-center gap-2 text-sm text-[#638451]"><ArrowLeft size={17} /> Cây của tôi</Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[.2em] text-[#78965e]">CHĂM SÓC MẦM XANH</p>
            <h1 className="mt-2 text-3xl font-semibold">Tưới nước cho cây</h1>
            <p className="mt-2 text-sm text-[#7d8978]">Dùng giọt nước tích lũy để giúp cây phát triển.</p>
          </div>
          <div className="rounded-2xl bg-[#315d3e] px-5 py-4 text-white">
            <p className="flex items-center gap-2 text-sm text-white/75"><Droplets size={17} /> Số dư hiện tại</p>
            <p className="mt-1 text-2xl font-bold">{balance.toLocaleString("vi-VN")} giọt</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20 text-[#638451]"><LoaderCircle className="animate-spin" /> <span className="ml-2">Đang tải...</span></div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <section className="rounded-3xl border border-[#e5ebdf] bg-white p-7">
              <h2 className="text-xl font-semibold">Chọn cây muốn tưới</h2>
              <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-[#f3f6ef] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTargetGroup("mine");
                    setTreeId(trees[0]?.id || "");
                    setSuccess(false);
                    setNotice("");
                  }}
                  className={`rounded-xl px-3 py-3 text-sm font-semibold ${targetGroup === "mine" ? "bg-white text-[#315d3e] shadow-sm" : "text-[#82907d]"}`}
                >
                  🌱 Cây của tôi ({trees.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetGroup("friends");
                    setTreeId(friendTrees[0]?.id || "");
                    setSuccess(false);
                    setNotice("");
                  }}
                  className={`rounded-xl px-3 py-3 text-sm font-semibold ${targetGroup === "friends" ? "bg-white text-[#315d3e] shadow-sm" : "text-[#82907d]"}`}
                >
                  💚 Cây bạn bè ({friendTrees.length})
                </button>
              </div>

              {visibleTrees.length === 0 ? (
                <div className="py-10 text-center">
                  <TreePine className="mx-auto text-[#88a478]" size={42} />
                  <p className="mt-3 font-semibold">
                    {targetGroup === "mine" ? "Bạn chưa có cây cần tưới" : "Chưa có cây bạn bè để tưới"}
                  </p>
                  <p className="mt-2 text-sm text-[#879184]">
                    {targetGroup === "mine"
                      ? "Bạn có thể tạo cây mới để bắt đầu."
                      : "Hãy kết bạn và tưới những cây được chia sẻ công khai."}
                  </p>
                  {targetGroup === "mine" ? (
                    <Link href="/trong-cay" className="mt-5 inline-block rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">Trồng cây</Link>
                  ) : (
                    <Link href="/ban-be" className="mt-5 inline-block rounded-full bg-[#315d3e] px-6 py-3 text-sm font-semibold text-white">Tìm bạn bè</Link>
                  )}
                </div>
              ) : (
                <form onSubmit={waterTree}>
                  <label className="mt-6 block text-sm font-semibold">Cây trong khu vườn</label>
                  <select value={treeId} onChange={(e) => { setTreeId(e.target.value); setSuccess(false); }} className="mt-2 w-full rounded-xl border border-[#dfe7d9] bg-white px-4 py-3 outline-none focus:border-[#719451]">
                    {visibleTrees.map((tree) => (
                      <option key={tree.id} value={tree.id}>
                        {tree.name} · {tree.treeCode}
                        {tree.owner ? ` · ${tree.owner.fullName}` : ""}
                      </option>
                    ))}
                  </select>

                  {selectedTree && (
                    <div className="mt-4 rounded-2xl bg-[#f4f7ef] p-4">
                      <p className="font-semibold">{selectedTree.name}</p>
                      {selectedTree.owner && (
                        <p className="mt-1 text-xs font-medium text-[#638451]">
                          Cây của {selectedTree.owner.fullName} · {selectedTree.owner.userCode}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-[#879184]">{regionNames[selectedTree.region] || selectedTree.region} · {selectedTree.waterDrops}/300 giọt</p>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e3eade]">
                        <div className="h-full rounded-full bg-[#79a45d]" style={{ width: `${Math.min(100, selectedTree.waterDrops / 3)}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="mt-6 rounded-xl bg-[#edf4e8] p-4">
                    <p className="text-sm font-semibold text-[#315d3e]">Lượng nước mỗi lần tưới</p>
                    <p className="mt-1 text-2xl font-bold text-[#315d3e]">5 giọt nước 💧</p>
                    <p className="mt-1 text-xs text-[#638451]">Mỗi người bạn chỉ nhận một lần tưới mỗi ngày từ bạn.</p>
                  </div>

                  <label className="mt-5 block text-sm font-semibold">Lời nhắn (không bắt buộc)</label>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={200} rows={3} placeholder="Gửi lời chúc đến mầm xanh..." className="mt-2 w-full resize-none rounded-xl border border-[#dfe7d9] px-4 py-3 outline-none focus:border-[#719451]" />

                  <button disabled={submitting || !treeId || amount < 1 || amount > 100 || amount > balance} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#315d3e] px-6 py-4 font-semibold text-white hover:bg-[#244d36] disabled:cursor-not-allowed disabled:opacity-50">
                    {submitting ? <><LoaderCircle className="animate-spin" size={18} /> Đang tưới cây...</> : <><Droplets size={18} /> Xác nhận tưới {amount} giọt</>}
                  </button>
                </form>
              )}
              {notice && <div className={`mt-5 rounded-xl p-4 text-sm ${success ? "bg-[#edf6e9] text-[#416d3b]" : "bg-[#fff4ed] text-[#9a5739]"}`}>{success && <CheckCircle2 className="mr-2 inline" size={17} />}{notice}</div>}
            </section>

            <section className="rounded-3xl border border-[#e5ebdf] bg-white p-7">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Quy tắc phát triển</h2>
                <button onClick={loadData} aria-label="Làm mới dữ liệu" className="rounded-full border border-[#e5ebdf] p-2"><RefreshCw size={16} /></button>
              </div>
              <div className="mt-6 space-y-4">
                {[
                  { range: "0–49 giọt", title: "Gieo hạt", icon: "🌱" },
                  { range: "50–149 giọt", title: "Cây con", icon: "🌿" },
                  { range: "150–299 giọt", title: "Đang phát triển", icon: "🌳" },
                  { range: "300 giọt", title: "Trưởng thành", icon: "🌲" },
                ].map((stage) => (
                  <div key={stage.title} className="flex items-center gap-4 rounded-2xl bg-[#f5f8f1] p-4">
                    <span className="text-3xl">{stage.icon}</span>
                    <div><p className="font-semibold">{stage.title}</p><p className="mt-1 text-xs text-[#879184]">{stage.range}</p></div>
                  </div>
                ))}
              </div>
              <div className="mt-6 rounded-2xl border border-[#e5ebdf] p-4 text-sm leading-6 text-[#7d8978]">
                Mỗi lần tưới sẽ trừ số giọt tương ứng trong ví và lưu lịch sử. Cây đạt 300 giọt sẽ chuyển sang trạng thái hoàn thành.
              </div>
              <Link href="/lich-su-vi" className="mt-5 block text-center text-sm font-semibold text-[#638451] hover:underline">Xem lịch sử giọt nước →</Link>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
