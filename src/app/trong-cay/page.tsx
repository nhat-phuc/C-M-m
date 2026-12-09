"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf, TreePine, ArrowLeft, Sprout, LoaderCircle, MapPin } from "lucide-react";

const regions = [
  { value: "NORTH", label: "Miền Bắc", description: "Khu vực phía Bắc Việt Nam" },
  { value: "CENTRAL", label: "Miền Trung", description: "Khu vực miền Trung Việt Nam" },
  { value: "SOUTH", label: "Miền Nam", description: "Khu vực phía Nam Việt Nam" },
];

type Species = {
  id: string;
  name: string;
  region: string;
  description: string | null;
  imageUrl: string;
};

export default function PlantTreePage() {
  const [region, setRegion] = useState("");
  const [species, setSpecies] = useState<Species[]>([]);
  const [selected, setSelected] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [createdCode, setCreatedCode] = useState("");

  useEffect(() => {
    if (!region) {
      setSpecies([]);
      setSelected("");
      setLoadingList(false);
      return;
    }

    let active = true;
    async function loadSpecies() {
      setLoadingList(true);
      setSelected("");
      setMessage("");
      try {
        const response = await fetch(`/api/tree-species?region=${region}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "Không tải được danh sách cây.");
        if (active) setSpecies(result.species);
      } catch (error) {
        if (active) {
          setSpecies([]);
          setMessage(error instanceof Error ? error.message : "Không tải được danh sách cây.");
        }
      } finally {
        if (active) setLoadingList(false);
      }
    }
    void loadSpecies();
    return () => { active = false; };
  }, [region]);

  async function createTree(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) {
      setMessage("Bạn hãy chọn một loại cây trước khi tiếp tục.");
      return;
    }
    setLoading(true);
    setMessage("");
    setCreatedCode("");

    try {
      const response = await fetch("/api/trees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ speciesId: selected, region }),
      });
      const result = await response.json();

      if (response.status === 401) {
        window.location.href = "/";
        return;
      }
      if (!response.ok || !result.success) {
        setMessage(result.message || "Không thể tạo cây.");
        return;
      }
      setCreatedCode(result.tree.treeCode);
      setMessage(result.message);
    } catch {
      setMessage("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f9f4] text-[#203b2b]">
      <header className="border-b border-[#e6ecdf] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold"><Leaf className="text-[#638451]" /> Cỏ Mềm</Link>
          <Link href="/cay-cua-toi" className="flex items-center gap-2 text-sm text-[#638451]"><ArrowLeft size={17} /> Cây của tôi</Link>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="mx-auto max-w-3xl text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8f0e2] text-[#638451]"><TreePine size={30} /></span>
          <p className="mt-5 text-xs font-bold tracking-[.2em] text-[#78965e]">GIEO MẦM TƯƠNG LAI</p>
          <h1 className="mt-3 text-3xl font-semibold md:text-4xl">Chọn cây cho khu vườn xanh</h1>
          <p className="mt-4 leading-7 text-[#7d8978]">Chọn khu vực bạn muốn góp xanh, sau đó chọn một loại cây trong danh sách.</p>
        </div>

        <div className="mx-auto mt-10 max-w-5xl rounded-3xl border border-[#e5ebdf] bg-white p-5 shadow-sm md:p-8">
          <h2 className="text-xl font-semibold">1. Chọn khu vực trồng cây</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {regions.map((item) => (
              <button type="button" key={item.value} onClick={() => setRegion(item.value)}
                className={`rounded-2xl border p-4 text-left transition ${region === item.value ? "border-[#719451] bg-[#f0f5eb] ring-1 ring-[#719451]" : "border-[#e5ebdf] hover:border-[#b8cba9]"}`}>
                <span className="flex items-center gap-2 font-semibold"><MapPin size={17} />{item.label}</span>
                <span className="mt-1 block text-xs text-[#879184]">{item.description}</span>
              </button>
            ))}
          </div>

          {region ? (
            <>
              <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">2. Chọn loại cây</h2>
                <button
                  type="button"
                  onClick={() => { setRegion(""); setSelected(""); setMessage(""); setCreatedCode(""); }}
                  className="text-sm font-semibold text-[#638451] hover:underline"
                >
                  ← Chọn khu vực khác
                </button>
              </div>
              <p className="mt-1 text-sm text-[#879184]">
                Danh sách cây thuộc {regions.find(x => x.value === region)?.label}
              </p>

              {loadingList ? (
                <div className="py-12 text-center text-sm text-gray-500"><LoaderCircle className="mx-auto mb-2 animate-spin" />Đang tải danh sách cây...</div>
              ) : species.length === 0 ? (
                <div className="mt-4 rounded-2xl bg-[#f5f8f1] p-8 text-center text-sm text-[#718071]">
                  Hiện chưa có loại cây nào được quản trị viên thêm cho khu vực này.
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {species.map((item) => (
                    <button type="button" key={item.id} onClick={() => { setSelected(item.id); setMessage(""); }}
                      className={`overflow-hidden rounded-2xl border text-left transition ${selected === item.id ? "border-[#719451] ring-2 ring-[#719451] bg-[#f5f9f1]" : "border-[#e5ebdf] hover:border-[#b8cba9]"}`}>
                      <div className="flex h-56 w-full items-center justify-center overflow-hidden rounded-t-2xl bg-[#f5f8f1]">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-contain object-center"
                          style={{ imageRendering: "auto" }}
                        />
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{item.name}</span>
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${selected === item.id ? "border-[#47734b] bg-[#47734b] text-white" : "border-gray-300"}`}>{selected === item.id ? "✓" : ""}</span>
                        </div>
                        {item.description && <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#879184]">{item.description}</p>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="mt-6 rounded-2xl bg-[#f5f8f1] p-5 text-center text-sm text-[#718071]">
              Hãy chọn một khu vực phía trên để xem các loại cây phù hợp.
            </div>
          )}

          <div className="mt-7 rounded-xl bg-[#f5f8f1] p-4 text-sm leading-6 text-[#718071]">
            Đây là cây ảo trong khu vườn trực tuyến. Việc tạo cây không đồng nghĩa với việc cây đã được trồng ngoài thực địa.
          </div>

          {region && (
          <button type="button" onClick={(event) => void createTree(event as unknown as React.FormEvent<HTMLFormElement>)} disabled={loading || loadingList || !selected} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#315d3e] px-6 py-4 font-semibold text-white transition hover:bg-[#244d36] disabled:opacity-50">
            {loading ? <><LoaderCircle className="animate-spin" size={18} /> Đang tạo cây...</> : <><TreePine size={18} /> Tạo cây của tôi</>}
          </button>
          )}

          {message && <div className={`mt-5 rounded-xl p-4 text-sm ${createdCode ? "bg-[#edf6e9] text-[#416d3b]" : "bg-[#fff4ed] text-[#9a5739]"}`}>{message}{createdCode && <p className="mt-2 font-bold">Mã cây: {createdCode}</p>}</div>}
          {createdCode && <Link href="/cay-cua-toi" className="mt-4 block text-center text-sm font-semibold text-[#638451] hover:underline">Xem khu vườn của tôi →</Link>}
        </div>
      </div>
    </main>
  );
}
