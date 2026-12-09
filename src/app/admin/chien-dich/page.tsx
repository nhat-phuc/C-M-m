"use client";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Save, Droplets, Megaphone } from "lucide-react";

type Policy = { id: string; code: string; name: string; amount: number; isEnabled: boolean; description: string | null };
export default function CampaignAdminPage() {
  const [items,setItems]=useState<Policy[]>([]);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState("");
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try { const r=await fetch("/api/admin/rewards",{cache:"no-store"});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.message||"Không tải được chính sách.");setItems(d.policies); }
    catch(e){setError(e instanceof Error?e.message:"Có lỗi xảy ra.");}finally{setLoading(false);}
  },[]);
  useEffect(()=>{void load();},[load]);
  function change(id:string,patch:Partial<Policy>){setItems(old=>old.map(x=>x.id===id?{...x,...patch}:x));}
  async function save(item:Policy){
    setSaving(item.id);setError("");setMessage("");
    try{const r=await fetch("/api/admin/rewards",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,amount:item.amount,isEnabled:item.isEnabled})});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.message||"Không lưu được.");setMessage(`Đã lưu: ${item.name}`);await load();}
    catch(e){setError(e instanceof Error?e.message:"Có lỗi xảy ra.");}finally{setSaving("");}
  }
  return <div className="mx-auto max-w-5xl">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Chiến dịch và phần thưởng</h1><p className="mt-1 text-sm text-gray-500">Thiết lập số giọt nước và bật/tắt từng chính sách.</p></div><button onClick={load} className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm"><RefreshCw size={16}/> Làm mới</button></div>
    {error&&<p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message&&<p className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}
    {loading?<p className="rounded-xl bg-white p-8 text-center">Đang tải chính sách...</p>:<div className="space-y-4">{items.map(item=><section key={item.id} className="rounded-2xl border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex gap-3"><span className="rounded-xl bg-green-50 p-3 text-green-700"><Droplets/></span><div><h2 className="font-bold">{item.name}</h2><p className="mt-1 text-xs text-gray-500">{item.description || item.code}</p><p className="mt-1 text-[11px] text-gray-400">{item.code}</p></div></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={item.isEnabled} onChange={e=>change(item.id,{isEnabled:e.target.checked})}/> Đang áp dụng</label></div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3"><label className="text-sm font-medium">Mức thưởng (giọt nước)<input type="number" min="0" max="100000" value={item.amount} onChange={e=>change(item.id,{amount:Number(e.target.value)})} className="mt-2 block w-40 rounded-xl border px-3 py-2"/></label><button disabled={saving===item.id} onClick={()=>void save(item)} className="flex items-center gap-2 rounded-xl bg-[#315d3e] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>{saving===item.id?"Đang lưu...":"Lưu thay đổi"}</button></div>
    </section>)}</div>}
    <p className="mt-4 rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-800">Lưu ý: trang này lưu cấu hình RewardPolicy. Các API phát thưởng hiện có thể vẫn đang dùng mức thưởng cố định trong mã nguồn; cần đồng bộ từng API phát thưởng trước khi thay đổi mức thưởng có hiệu lực trên giao dịch.</p>
  </div>;
}
