"use client";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, Eye, EyeOff, TreePine } from "lucide-react";

type Tree = {
  id: string; treeCode: string; name: string; region: string; stage: string;
  waterDrops: number; isPublic: boolean; isCompleted: boolean;
  owner: { fullName: string; email: string; userCode: string };
};
const stageName: Record<string, string> = {
  SEED: "Gieo hạt", SAPLING: "Cây con", GROWING: "Trưởng thành", COMPLETE: "Hoàn thành",
};
const regionName: Record<string, string> = { NORTH: "Miền Bắc", CENTRAL: "Miền Trung", SOUTH: "Miền Nam" };

export default function TreesAdminPage() {
  const [trees, setTrees] = useState<Tree[]>([]);
  const [q, setQ] = useState("");
  const [visibility, setVisibility] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const p = new URLSearchParams();
      if (q.trim()) p.set("q", q.trim());
      if (visibility) p.set("visibility", visibility);
      const r = await fetch(`/api/admin/trees?${p}`, { cache: "no-store" });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.message || "Không tải được dữ liệu cây.");
      setTrees(d.trees);
    } catch (e) { setError(e instanceof Error ? e.message : "Có lỗi xảy ra."); }
    finally { setLoading(false); }
  }, [q, visibility]);

  useEffect(() => { void load(); }, [load]);

  async function toggle(tree: Tree) {
    const r = await fetch("/api/admin/trees", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ treeId: tree.id, isPublic: !tree.isPublic }),
    });
    const d = await r.json();
    if (!r.ok || !d.success) { setError(d.message || "Cập nhật thất bại."); return; }
    setMessage(d.message); await load();
  }

  return <div className="mx-auto max-w-7xl">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold">Quản lý cây xanh</h1><p className="mt-1 text-sm text-gray-500">Theo dõi cây do thành viên trồng và quản lý trạng thái công khai.</p></div>
      <button onClick={load} className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm"><RefreshCw size={16}/> Làm mới</button>
    </div>
    <div className="mb-4 flex flex-wrap gap-3 rounded-2xl border bg-white p-4">
      <label className="flex min-w-[230px] flex-1 items-center gap-2 rounded-xl border px-3"><Search size={17}/><input className="w-full py-2 outline-none" placeholder="Tìm tên cây, mã cây, thành viên..." value={q} onChange={e=>setQ(e.target.value)}/></label>
      <select className="rounded-xl border px-3 py-2 text-sm" value={visibility} onChange={e=>setVisibility(e.target.value)}>
        <option value="">Tất cả trạng thái</option><option value="public">Đang công khai</option><option value="private">Đang ẩn</option>
      </select>
    </div>
    {message && <p className="mb-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}
    {error && <p className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="overflow-hidden rounded-2xl border bg-white">
      {loading ? <p className="p-8 text-center text-sm text-gray-500">Đang tải...</p> : trees.length === 0 ? <p className="p-8 text-center text-sm text-gray-500">Chưa có cây phù hợp.</p> :
      <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-[#edf5e9] text-[#315d3e]"><tr>{["Cây / Mã cây","Chủ sở hữu","Khu vực","Tiến độ","Trạng thái","Thao tác"].map(x=><th key={x} className="p-4">{x}</th>)}</tr></thead>
        <tbody>{trees.map(t=><tr key={t.id} className="border-t">
          <td className="p-4"><b>{t.name}</b><p className="text-xs text-gray-500">{t.treeCode}</p></td>
          <td className="p-4">{t.owner.fullName}<p className="text-xs text-gray-500">{t.owner.email}</p></td>
          <td className="p-4">{regionName[t.region] || t.region}</td>
          <td className="p-4"><b>{t.waterDrops}/300 giọt</b><p className="text-xs text-gray-500">{stageName[t.stage] || t.stage}</p><div className="mt-2 h-1.5 w-28 rounded-full bg-gray-100"><div className="h-1.5 rounded-full bg-green-600" style={{width:`${Math.min(100,t.waterDrops/3)}%`}}/></div></td>
          <td className="p-4">{t.isPublic ? "Công khai" : "Đang ẩn"}</td>
          <td className="p-4"><button onClick={()=>void toggle(t)} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-gray-50">{t.isPublic?<><EyeOff size={15}/> Ẩn cây</>:<><Eye size={15}/> Công khai</>}</button></td>
        </tr>)}</tbody>
      </table></div>}
    </div>
  </div>;
}
