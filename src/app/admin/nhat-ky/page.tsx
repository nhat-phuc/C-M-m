"use client";
import { useCallback,useEffect,useState } from "react";
import { RefreshCw,ClipboardList } from "lucide-react";
type Log={id:string;action:string;entity:string;entityId:string|null;ipAddress:string|null;createdAt:string;actor:{fullName:string;email:string;role:string};oldData:unknown;newData:unknown};
export default function AuditPage(){
 const [logs,setLogs]=useState<Log[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);setError("");try{const r=await fetch("/api/admin/audit-logs",{cache:"no-store"});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.message||"Không tải được nhật ký.");setLogs(d.logs);}catch(e){setError(e instanceof Error?e.message:"Có lỗi xảy ra.");}finally{setLoading(false);}},[]);
 useEffect(()=>{void load();},[load]);
 return <div className="mx-auto max-w-7xl"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Nhật ký quản trị</h1><p className="mt-1 text-sm text-gray-500">Lịch sử thao tác được ghi nhận trên hệ thống.</p></div><button onClick={load} className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm"><RefreshCw size={16}/> Làm mới</button></div>
 {error&&<p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
 <div className="overflow-hidden rounded-2xl border bg-white">{loading?<p className="p-8 text-center">Đang tải nhật ký...</p>:logs.length===0?<p className="p-8 text-center text-sm text-gray-500">Chưa có bản ghi nhật ký.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#edf5e9] text-[#315d3e]"><tr>{["Thời gian","Người thực hiện","Thao tác","Đối tượng","Mã đối tượng","IP"].map(x=><th key={x} className="p-4">{x}</th>)}</tr></thead><tbody>{logs.map(x=><tr key={x.id} className="border-t"><td className="p-4 whitespace-nowrap">{new Date(x.createdAt).toLocaleString("vi-VN")}</td><td className="p-4">{x.actor.fullName}<p className="text-xs text-gray-500">{x.actor.email}</p></td><td className="p-4 font-medium">{x.action}</td><td className="p-4">{x.entity}</td><td className="p-4 text-xs text-gray-500">{x.entityId||"—"}</td><td className="p-4">{x.ipAddress||"—"}</td></tr>)}</tbody></table></div>}</div>
 <p className="mt-3 text-xs text-gray-400">Nhật ký chỉ đọc. Một số thao tác cũ có thể chưa có bản ghi nếu trước đây chưa bật ghi nhận audit.</p></div>;
}
