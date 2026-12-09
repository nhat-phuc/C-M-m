import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAccountUser } from "@/lib/account-api";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const user = await getAccountUser(request);
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ success: true, notifications });
  } catch (error) {
    console.error("ACCOUNT_NOTIFICATIONS_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải thông báo." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const user = await getAccountUser(request);
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    const body = await request.json();

    if (body.all === true) {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });
    } else if (typeof body.id === "string") {
      await prisma.notification.updateMany({
        where: { id: body.id, userId: user.id },
        data: { isRead: true },
      });
    } else {
      return NextResponse.json({ success: false, message: "Thiếu mã thông báo." }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "Đã cập nhật thông báo." });
  } catch (error) {
    console.error("ACCOUNT_NOTIFICATIONS_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật thông báo." }, { status: 500 });
  }
}
