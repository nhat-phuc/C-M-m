"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, Wallet } from "lucide-react";

type Payment = {
  id:string;
  method:string;
  status:string;
  amount:number;
  transactionRef:string|null;
  createdAt:string;
  order:{id:string;orderCode:string;status:string;recipientName:string;phone:string;total:number};
};

const money=(n:number)=>new Intl.NumberFormat("vi-VN").format(n)+" ₫";
const labels:Record<string,string>={PENDING:"Chờ thanh toán",PAID:"Đã thanh toán",FAILED:"Thất bại",REFUNDED:"Đã hoàn tiền"};

export default function AdminPayments(){
  const [items,setItems]=useState<Payment[]>([]);
  const [message,setMessage]=useState("");
  const [refs,setRefs]=useState<Record<string,string>>({});
  const [loading,setLoading]=useState(false);

  async function load(){
    setLoading(true);
    try{
      const res=await fetch("/api/admin/payments",{cache:"no-store"});
      const data=await res.json();
      if(!res.ok||!data.success) throw new Error(data.message||"Không tải được thanh toán");
      setItems(data.payments);
    }catch(e){setMessage(e instanceof Error?e.message:"Có lỗi xảy ra");}
    finally{setLoading(false);}
  }

  useEffect(()=>{void load();},[]);

  async function update(item:Payment,status:string){
    if(status==="PAID"&&!window.confirm("Bạn đã xác minh tiền thực nhận cho đơn hàng này chưa?"))return;
    const res=await fetch("/api/admin/payments",{
      method:"PATCH",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({paymentId:item.id,status,transactionRef:refs[item.id]??item.transactionRef}),
    });
    const data=await res.json();
    setMessage(data.message||"Đã cập nhật");
    await load();
  }

  return(
    <main className="min-h-screen bg-[#f5f7f2] p-5 text-[#20352a] md:p-9">
      <div className="mx-auto max-w-6xl">
        <a href="/admin" className="mb-5 inline-flex items-center gap-2 text-sm text-[#52734d]"><ArrowLeft size={16}/> Quản trị</a>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm text-gray-500">Cỏ Mềm · Admin</p><h1 className="mt-1 text-3xl font-bold">Quản lý thanh toán</h1></div>
          <button onClick={load} className="rounded-xl border bg-white px-4 py-2"><RefreshCw size={16} className="mr-2 inline"/> Làm mới</button>
        </header>
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Chỉ xác nhận “Đã thanh toán” sau khi kiểm tra tiền thực nhận hoặc đối soát giao dịch. Hệ thống hiện chưa kết nối cổng thanh toán tự động.</p>
        {message&&<p className="mb-4 rounded-xl bg-white p-3 text-sm">{message}</p>}
        {loading&&<p className="mb-4 text-sm text-gray-500">Đang tải...</p>}
        <div className="space-y-4">
          {items.map(item=>(
            <article key={item.id} className="rounded-2xl border border-[#e3e9df] bg-white p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div><h2 className="font-bold">{item.order.orderCode}</h2><p className="mt-1 text-xs text-gray-500">{new Date(item.createdAt).toLocaleString("vi-VN")}</p></div>
                <span className="rounded-full bg-[#edf5e9] px-3 py-1 text-xs font-semibold">{labels[item.status]||item.status}</span>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div><p className="text-gray-500">Người nhận</p><p className="mt-1 font-medium">{item.order.recipientName}</p><p className="text-gray-500">{item.order.phone}</p></div>
                <div><p className="text-gray-500">Phương thức</p><p className="mt-1 font-medium">{item.method}</p></div>
                <div><p className="text-gray-500">Số tiền</p><p className="mt-1 text-lg font-bold text-[#315d3e]">{money(item.amount)}</p></div>
              </div>
              <label className="mt-4 block text-sm font-medium">Mã giao dịch / nội dung chuyển khoản
                <input value={refs[item.id]??item.transactionRef??""} onChange={e=>setRefs({...refs,[item.id]:e.target.value})} className="mt-2 w-full rounded-xl border p-3 font-normal" placeholder="Nhập mã giao dịch nếu có"/>
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                {["PENDING","PAID","FAILED","REFUNDED"].map(status=><button key={status} disabled={item.status==="REFUNDED"&&status!=="REFUNDED"} onClick={()=>update(item,status)} className={`rounded-xl px-4 py-2 text-sm font-medium ${item.status===status?"bg-[#315d3e] text-white":"border hover:bg-gray-50"}`}>{labels[status]}</button>)}
              </div>
            </article>
          ))}
          {!items.length&&!loading&&<div className="rounded-2xl bg-white p-12 text-center text-gray-500"><Wallet className="mx-auto mb-3" size={35}/>Chưa có giao dịch thanh toán.</div>}
        </div>
      </div>
    </main>
  );
}
