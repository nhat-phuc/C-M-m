"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf, TreePine, Sprout, Droplets, Plus, ArrowLeft, RefreshCw, LoaderCircle } from "lucide-react";

type Tree = {
  id: string;
  treeCode: string;
  name: string;
  region: string;
  type: string;
  stage: string;
  waterDrops: number;
  progress: number;
  isCompleted: boolean;
  createdAt: string;
};

const regions: Record<string, string> = {
  NORTH: "Miền Bắc",
  CENTRAL: "Miền Trung",
  SOUTH: "Miền Nam",
};

const stages: Record<string, string> = {
  SEED: "Giai đoạn gieo hạt",
  SAPLING: "Giai đoạn cây con",
  GROWING: "Giai đoạn phát triển",
  COMPLETE: "Đã trưởng thành",
};

export default function MyTreesPage() {
  const [trees, setTrees] = useState<Tree[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadTrees() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/trees", { cache: "no-store" });
      const result = await response.json();

      if (response.status === 401) {
        window.location.href = "/";
        return;
      }

      if (!response.ok || !result.success) {
        setError(result.message || "Không thể tải cây.");
        return;
      }

      setTrees(result.trees);
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTrees();
  }, []);

  return (
    <main className="min-h-screen bg-[#f7f9f4] text-[#203b2b]">
      <header className="border-b border-[#e6ecdf] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl"><Leaf className="text-[#638451]" /> Cỏ Mềm</Link>
          <Link href="/tai-khoan" className="flex items-center gap-2 text-sm text-[#638451]"><ArrowLeft size={17} /> Tài khoản</Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[.2em] text-[#78965e]">KHU VƯỜN CỦA BẠN</p>
            <h1 className="mt-2 text-3xl font-semibold">Cây của tôi</h1>
            <p className="mt-2 text-sm text-[#7d8978]">Theo dõi những mầm xanh bạn đang chăm sóc.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={loadTrees} className="flex items-center gap-2 rounded-full border border-[#dce6d6] bg-white px-4 py-3 text-sm"><RefreshCw size={16} /> Làm mới</button>
            <Link href="/trong-cay" className="flex items-center gap-2 rounded-full bg-[#315d3e] px-5 py-3 text-sm font-semibold text-white"><Plus size={17} /> Trồng cây</Link>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#e5ebdf] bg-white p-5"><p className="text-sm text-[#879184]">Tổng số cây</p><p className="mt-2 text-3xl font-bold">{trees.length}</p></div>
          <div className="rounded-2xl border border-[#e5ebdf] bg-white p-5"><p className="text-sm text-[#879184]">Cây hoàn thành</p><p className="mt-2 text-3xl font-bold text-[#638451]">{trees.filter(t => t.isCompleted).length}</p></div>
          <div className="col-span-2 rounded-2xl border border-[#e5ebdf] bg-white p-5 md:col-span-1"><p className="text-sm text-[#879184]">Tổng giọt đã tưới</p><p className="mt-2 text-3xl font-bold">{trees.reduce((sum, t) => sum + t.waterDrops, 0)}</p></div>
        </div>

        {loading && <div className="flex justify-center py-20 text-[#638451]"><LoaderCircle className="animate-spin" /> <span className="ml-2">Đang tải khu vườn...</span></div>}
        {!loading && error && <div className="mt-8 rounded-2xl bg-white p-8 text-center text-red-700">{error}</div>}

        {!loading && !error && trees.length === 0 && (
          <div className="mt-8 rounded-3xl border border-dashed border-[#cbd9c5] bg-white px-6 py-16 text-center">
            <Sprout size={48} className="mx-auto text-[#83a36c]" />
            <h2 className="mt-4 text-xl font-semibold">Khu vườn của bạn đang chờ mầm xanh đầu tiên</h2>
            <p className="mt-2 text-sm text-[#879184]">Tạo cây đầu tiên và bắt đầu hành trình chăm sóc cây.</p>
            <Link href="/trong-cay" className="mt-6 inline-flex rounded-full bg-[#315d3e] px-7 py-3 font-semibold text-white">Bắt đầu trồng cây</Link>
          </div>
        )}

        {!loading && trees.length > 0 && (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {trees.map((tree) => (
              <article key={tree.id} className="rounded-3xl border border-[#e5ebdf] bg-white p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4e8] text-[#638451]"><TreePine size={25} /></span>
                    <div><h2 className="font-semibold">{tree.name}</h2><p className="mt-1 text-xs text-[#879184]">{tree.treeCode}</p></div>
                  </div>
                  <span className="rounded-full bg-[#edf4e8] px-3 py-1 text-xs font-semibold text-[#557b43]">{tree.type === "VIRTUAL" ? "Cây ảo" : "Cây thật"}</span>
                </div>
                <div className="mt-5 flex justify-between text-sm"><span className="text-[#879184]">{regions[tree.region] || tree.region}</span><span className="font-semibold">{stages[tree.stage] || tree.stage}</span></div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#edf1e9]"><div className="h-full rounded-full bg-[#79a45d]" style={{ width: `${tree.progress}%` }} /></div>
                <div className="mt-2 flex justify-between text-xs text-[#879184]"><span>{tree.waterDrops}/300 giọt</span><span>{tree.progress}%</span></div>
                <div className="mt-5 flex items-center justify-between border-t border-[#edf0e9] pt-4">
                  <span className="flex items-center gap-1 text-sm text-[#638451]"><Droplets size={16} /> {tree.waterDrops} giọt nước</span>
                  <span className="text-xs text-[#879184]">{tree.isCompleted ? "Đã hoàn thành" : "Đang phát triển"}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
