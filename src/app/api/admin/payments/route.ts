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

export async function GET(request: NextRequest) {
  await connection();
  try {
    if (!await getAdmin(request)) return NextResponse.json({ success: false, message: "Không có quyền xem thanh toán." }, { status: 403 });
    const payments = await prisma.payment.findMany({
      include: { order: { select: { id: true, orderCode: true, status: true, recipientName: true, phone: true, total: true } } },
      orderBy: { createdAt: "desc" },
      take: 300,
    });
    return NextResponse.json({ success: true, payments });
  } catch (error) {
    console.error("ADMIN_PAYMENTS_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải thanh toán." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ success: false, message: "Không có quyền cập nhật thanh toán." }, { status: 403 });

    const parsed = z.object({
      paymentId: z.string().min(1),
      status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]),
      transactionRef: z.string().max(200).nullable().optional(),
    }).safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, message: "Dữ liệu thanh toán không hợp lệ." }, { status: 400 });

    const old = await prisma.payment.findUnique({ where: { id: parsed.data.paymentId } });
    if (!old) return NextResponse.json({ success: false, message: "Không tìm thấy giao dịch." }, { status: 404 });
    if (old.status === "REFUNDED" && parsed.data.status !== "REFUNDED") {
      return NextResponse.json({ success: false, message: "Giao dịch đã hoàn tiền không thể đổi trạng thái." }, { status: 409 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.payment.update({
        where: { id: old.id },
        data: {
          status: parsed.data.status,
          transactionRef: parsed.data.transactionRef === undefined ? old.transactionRef : parsed.data.transactionRef,
          paidAt: parsed.data.status === "PAID" ? (old.paidAt || new Date()) : old.paidAt,
        },
      });
      await tx.adminAuditLog.create({
        data: { actorId: admin.id, action: "UPDATE_PAYMENT", entity: "Payment", entityId: old.id,
          oldData: { status: old.status }, newData: { status: result.status, transactionRef: result.transactionRef } },
      });
      return result;
    });
    return NextResponse.json({ success: true, message: "Đã cập nhật trạng thái thanh toán.", payment: updated });
  } catch (error) {
    console.error("ADMIN_PAYMENTS_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật thanh toán." }, { status: 400 });
  }
}
