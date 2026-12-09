import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const token = request.cookies.get("co_mem_token")?.value;
    if (!token) {
      return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload?.sub) {
      return NextResponse.json({ success: false, message: "Phiên đăng nhập không hợp lệ." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        userCode: true,
        fullName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        role: true,
        status: true,
        waterBalance: true,
        totalWaterEarned: true,
        createdAt: true,
        trees: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            treeCode: true,
            name: true,
            region: true,
            type: true,
            stage: true,
            waterDrops: true,
            isCompleted: true,
            createdAt: true,
          },
        },
        walletTransactions: {
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            id: true,
            type: true,
            amount: true,
            balanceAfter: true,
            description: true,
            createdAt: true,
          },
        },
      },
    });

    if (!user || user.status !== "ACTIVE") {
      const response = NextResponse.json(
        { success: false, message: "Tài khoản không tồn tại hoặc đã bị khóa." },
        { status: 401 }
      );
      response.cookies.delete("co_mem_token");
      return response;
    }

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error("ACCOUNT_SUMMARY_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải dữ liệu tài khoản." }, { status: 500 });
  }
}
