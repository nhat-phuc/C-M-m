import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  await connection();

  try {
    const token = request.cookies.get("co_mem_token")?.value;

    if (!token) {
      return NextResponse.json({ success: false, message: "Bạn chưa đăng nhập." }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload?.sub) {
      return NextResponse.json({ success: false, message: "Phiên đăng nhập không hợp lệ." }, { status: 401 });
    }

    // Luôn đọc quyền mới nhất từ database, không tin role trong JWT.
    const admin = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, fullName: true, email: true, role: true, status: true },
    });

    const allowedRoles = ["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF"];

    if (!admin || admin.status !== "ACTIVE" || !allowedRoles.includes(admin.role)) {
      return NextResponse.json({ success: false, message: "Bạn không có quyền truy cập khu vực quản trị." }, { status: 403 });
    }

    const [totalUsers, activeUsers, totalTrees, completedTrees, totalTransactions, totalWater] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { status: "ACTIVE" } }),
        prisma.tree.count(),
        prisma.tree.count({ where: { isCompleted: true } }),
        prisma.walletTransaction.count(),
        prisma.user.aggregate({ _sum: { totalWaterEarned: true } }),
      ]);

    return NextResponse.json({
      success: true,
      admin,
      stats: {
        totalUsers,
        activeUsers,
        totalTrees,
        completedTrees,
        totalTransactions,
        totalWaterEarned: totalWater._sum.totalWaterEarned ?? 0,
      },
    });
  } catch (error) {
    console.error("ADMIN_OVERVIEW_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải dữ liệu quản trị." }, { status: 500 });
  }
}
