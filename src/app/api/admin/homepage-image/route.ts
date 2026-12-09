import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { z } from "zod";

async function getAdmin(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, status: true },
  });

  if (
    !user ||
    user.status !== "ACTIVE" ||
    !["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(user.role)
  ) return null;

  return user;
}

const schema = z.object({
  imageUrl: z.string().trim().url().max(2000),
});

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json({ success: false, message: "Bạn không có quyền quản lý." }, { status: 403 });
    }

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: "Đường dẫn ảnh không hợp lệ." }, { status: 400 });
    }

    const setting = await prisma.siteSetting.upsert({
      where: { key: "HOMEPAGE_HERO_IMAGE" },
      create: { key: "HOMEPAGE_HERO_IMAGE", value: parsed.data.imageUrl },
      update: { value: parsed.data.imageUrl },
    });

    await prisma.adminAuditLog.create({
      data: {
        actorId: admin.id,
        action: "UPDATE_HOMEPAGE_IMAGE",
        entity: "SiteSetting",
        entityId: setting.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Đã cập nhật ảnh trang chủ.",
      imageUrl: setting.value,
    });
  } catch (error) {
    console.error("HOMEPAGE_IMAGE_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể lưu ảnh." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json({ success: false, message: "Bạn không có quyền quản lý." }, { status: 403 });
    }

    await prisma.siteSetting.upsert({
      where: { key: "HOMEPAGE_HERO_IMAGE" },
      create: { key: "HOMEPAGE_HERO_IMAGE", value: null },
      update: { value: null },
    });

    await prisma.adminAuditLog.create({
      data: {
        actorId: admin.id,
        action: "DELETE_HOMEPAGE_IMAGE",
        entity: "SiteSetting",
        entityId: "HOMEPAGE_HERO_IMAGE",
      },
    });

    return NextResponse.json({ success: true, message: "Đã xóa ảnh trang chủ." });
  } catch (error) {
    console.error("HOMEPAGE_IMAGE_DELETE_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể xóa ảnh." }, { status: 500 });
  }
}
