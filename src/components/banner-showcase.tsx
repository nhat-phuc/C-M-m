"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

type Banner = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  buttonText: string | null;
  buttonUrl: string | null;
};

export default function BannerShowcase() {
  const [banners, setBanners] = useState<Banner[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/banners", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data.success) setBanners(data.banners || []);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (!banners.length) return null;

  return (
    <section aria-label="Banner chương trình" className="mx-auto max-w-7xl space-y-4 px-5 pt-6">
      {banners.map((banner) => (
        <article key={banner.id} className="relative isolate flex min-h-[260px] items-center overflow-hidden rounded-[24px] bg-[#244d36] px-6 py-10 text-white sm:min-h-[320px] sm:px-12 sm:py-14 lg:min-h-[380px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner.imageUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-contain sm:object-cover object-center" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#142d20]/90 via-[#142d20]/65 to-transparent" />
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold leading-tight sm:text-4xl">{banner.title}</h2>
            {banner.subtitle && <p className="mt-4 max-w-lg text-sm leading-7 text-white/90 sm:text-base">{banner.subtitle}</p>}
            {banner.buttonText && banner.buttonUrl && (
              <a href={banner.buttonUrl} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#315d3e] hover:bg-[#edf4e8]">
                {banner.buttonText} <ArrowRight size={16} />
              </a>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
