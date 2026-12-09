import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();
  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { key: "HOMEPAGE_HERO_IMAGE" },
      select: { value: true },
    });

    return NextResponse.json(
      { success: true, imageUrl: setting?.value || null },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("HOMEPAGE_IMAGE_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải ảnh trang chủ." },
      { status: 500 }
    );
  }
}
