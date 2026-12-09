import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();
  try {
    const banners = await prisma.banner.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true, title: true, subtitle: true, imageUrl: true,
        buttonText: true, buttonUrl: true,
      },
    });
    return NextResponse.json({ success: true, banners }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("PUBLIC_BANNERS_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải banner." }, { status: 500 });
  }
}
