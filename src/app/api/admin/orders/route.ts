import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { z } from "zod";

async function getAdmin(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true, status: true } });
  if (!user || user.status !== "ACTIVE" || !["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(user.role)) return null;
  return user;
}

const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export async function GET(request: NextRequest) {
  await connection();
  try {
    if (!await getAdmin(request)) return NextResponse.json({ success: false, message: "Không có quyền xem đơn hàng." }, { status: 403 });
    const status = request.nextUrl.searchParams.get("status") || "";
    if (status && !statuses.includes(status as typeof statuses[number])) {
      return NextResponse.json({ success: false, message: "Trạng thái không hợp lệ." }, { status: 400 });
    }
    const orders = await prisma.order.findMany({
      where: status ? { status: status as typeof statuses[number] } : {},
      include: {
        items: true,
        payments: true,
        user: { select: { id: true, userCode: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ success: true, orders });
  } catch (error) {
    console.error("ADMIN_ORDERS_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải đơn hàng." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ success: false, message: "Không có quyền cập nhật đơn hàng." }, { status: 403 });
    const body = await request.json();
    const parsed = z.object({ orderId: z.string().min(1), status: z.enum(statuses) }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, message: "Dữ liệu cập nhật không hợp lệ." }, { status: 400 });

    const old = await prisma.order.findUnique({ where: { id: parsed.data.orderId } });
    if (!old) return NextResponse.json({ success: false, message: "Không tìm thấy đơn hàng." }, { status: 404 });
    if (old.status === "CANCELLED" && parsed.data.status !== "CANCELLED") {
      return NextResponse.json({ success: false, message: "Đơn đã hủy không thể mở lại tự động." }, { status: 409 });
    }
    if (parsed.data.status === "CANCELLED" && old.status !== "CANCELLED") {
      return NextResponse.json({ success: false, message: "Vui lòng xử lý hoàn kho trước khi hủy đơn. Chức năng hủy sẽ được bổ sung riêng." }, { status: 409 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.order.update({ where: { id: old.id }, data: { status: parsed.data.status } });
      await tx.adminAuditLog.create({
        data: { actorId: admin.id, action: "UPDATE_ORDER_STATUS", entity: "Order", entityId: old.id,
          oldData: { status: old.status }, newData: { status: result.status } },
      });
      return result;
    });
    return NextResponse.json({ success: true, message: "Đã cập nhật trạng thái đơn hàng.", order: updated });
  } catch (error) {
    console.error("ADMIN_ORDERS_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật đơn hàng." }, { status: 400 });
  }
}
