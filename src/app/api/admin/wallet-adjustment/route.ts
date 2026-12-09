import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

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
    !["SUPER_ADMIN", "ADMIN"].includes(user.role)
  ) return null;

  return user;
}

export async function POST(request: NextRequest) {
  await connection();

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Bạn không có quyền thực hiện thao tác này." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const memberId = typeof body.memberId === "string" ? body.memberId : "";
    const amount = Number(body.amount);
    const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";

    if (
      !memberId ||
      !Number.isSafeInteger(amount) ||
      amount === 0 ||
      Math.abs(amount) > 100000 ||
      !reason
    ) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập số nước hợp lệ và lý do điều chỉnh." },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: memberId },
      select: { id: true, fullName: true, role: true, waterBalance: true },
    });

    if (!target) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy thành viên." },
        { status: 404 }
      );
    }

    if (target.role === "SUPER_ADMIN" && admin.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, message: "Chỉ SUPER_ADMIN được điều chỉnh ví của SUPER_ADMIN." },
        { status: 403 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      if (amount > 0) {
        await tx.user.update({
          where: { id: memberId },
          data: {
            waterBalance: { increment: amount },
            totalWaterEarned: { increment: amount },
          },
        });
      } else {
        const changed = await tx.user.updateMany({
          where: {
            id: memberId,
            waterBalance: { gte: Math.abs(amount) },
          },
          data: {
            waterBalance: { decrement: Math.abs(amount) },
          },
        });

        if (changed.count !== 1) {
          throw new Error("INSUFFICIENT_BALANCE");
        }
      }

      const updated = await tx.user.findUniqueOrThrow({
        where: { id: memberId },
        select: { id: true, fullName: true, waterBalance: true, totalWaterEarned: true },
      });

      await tx.walletTransaction.create({
        data: {
          userId: memberId,
          type: "ADMIN_ADJUSTMENT",
          amount,
          balanceAfter: updated.waterBalance,
          referenceType: "ADMIN_ADJUSTMENT",
          referenceId: admin.id,
          description: `${amount > 0 ? "Admin cộng" : "Admin trừ"} ${Math.abs(amount)} giọt nước. Lý do: ${reason}`,
        },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: admin.id,
          action: amount > 0 ? "ADMIN_ADD_WATER" : "ADMIN_DEDUCT_WATER",
          entity: "User",
          entityId: memberId,
          oldData: { waterBalance: target.waterBalance },
          newData: {
            waterBalance: updated.waterBalance,
            amount,
            reason,
          },
          ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
        },
      });

      return updated;
    });

    return NextResponse.json({
      success: true,
      message: amount > 0
        ? `Đã cộng ${amount.toLocaleString("vi-VN")} giọt nước cho ${target.fullName}.`
        : `Đã trừ ${Math.abs(amount).toLocaleString("vi-VN")} giọt nước của ${target.fullName}.`,
      member: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") {
      return NextResponse.json(
        { success: false, message: "Số dư của thành viên không đủ để trừ." },
        { status: 400 }
      );
    }

    console.error("ADMIN_WALLET_ADJUSTMENT_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể điều chỉnh ví nước lúc này." },
      { status: 500 }
    );
  }
}
