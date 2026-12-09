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
  if (!user || user.status !== "ACTIVE" ||
      !["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(user.role)) return null;
  return user;
}

const schema = z.object({
  title: z.string().trim().min(2).max(200),
  subtitle: z.string().max(1000).nullable().optional(),
  imageUrl: z.string().url(),
  buttonText: z.string().max(60).nullable().optional(),
  buttonUrl: z.string().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

export async function GET(request: NextRequest) {
  await connection();
  try {
    if (!await getAdmin(request)) {
      return NextResponse.json({ success: false, message: "Không có quyền quản lý banner." }, { status: 403 });
    }
    const banners = await prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
    return NextResponse.json({ success: true, banners });
  } catch (error) {
    console.error("ADMIN_BANNERS_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải banner." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ success: false, message: "Không có quyền quản lý banner." }, { status: 403 });

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, message: "Thông tin banner không hợp lệ." }, { status: 400 });

    const banner = await prisma.$transaction(async (tx) => {
      const created = await tx.banner.create({
        data: {
          ...parsed.data,
          subtitle: parsed.data.subtitle || null,
          buttonText: parsed.data.buttonText || null,
          buttonUrl: parsed.data.buttonUrl || null,
        },
      });
      await tx.adminAuditLog.create({
        data: { actorId: admin.id, action: "CREATE_BANNER", entity: "Banner", entityId: created.id,
          newData: { title: created.title, isActive: created.isActive } },
      });
      return created;
    });
    return NextResponse.json({ success: true, message: "Đã tạo banner.", banner }, { status: 201 });
  } catch (error) {
    console.error("ADMIN_BANNERS_POST_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tạo banner." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ success: false, message: "Không có quyền quản lý banner." }, { status: 403 });

    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const parsed = schema.partial().safeParse(body.data);
    if (!id || !parsed.success || Object.keys(parsed.data || {}).length === 0) {
      return NextResponse.json({ success: false, message: "Dữ liệu cập nhật không hợp lệ." }, { status: 400 });
    }
    const old = await prisma.banner.findUnique({ where: { id } });
    if (!old) return NextResponse.json({ success: false, message: "Không tìm thấy banner." }, { status: 404 });

    const banner = await prisma.$transaction(async (tx) => {
      const updated = await tx.banner.update({ where: { id }, data: parsed.data });
      await tx.adminAuditLog.create({
        data: { actorId: admin.id, action: "UPDATE_BANNER", entity: "Banner", entityId: id,
          oldData: { title: old.title, isActive: old.isActive },
          newData: { title: updated.title, isActive: updated.isActive } },
      });
      return updated;
    });
    return NextResponse.json({ success: true, message: "Đã cập nhật banner.", banner });
  } catch (error) {
    console.error("ADMIN_BANNERS_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật banner." }, { status: 400 });
  }
}
