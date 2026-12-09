import type { Metadata } from "next";
import "./globals.css";
import SiteNavigation from "@/components/site-navigation";

export const metadata: Metadata = {
  title: "Cỏ Mềm | Sống xanh mỗi ngày",
  description: "Khám phá sản phẩm thiên nhiên, tích lũy giọt nước và cùng Cỏ Mềm nuôi dưỡng những mầm cây xanh.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body><SiteNavigation />{children}</body>
    </html>
  );
}
