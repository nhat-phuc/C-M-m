import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAccountUser } from "@/lib/account-api";
import { z } from "zod";

const schema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(20).optional().nullable(),
});

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const user = await getAccountUser(request);
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, message: "Thông tin chưa hợp lệ." }, { status: 400 });

    const phone = parsed.data.phone?.trim() || null;
    if (phone && phone.length < 9) {
      return NextResponse.json({ success: false, message: "Số điện thoại phải có ít nhất 9 ký tự." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { fullName: parsed.data.fullName, phone },
      select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, userCode: true },
    });
    return NextResponse.json({ success: true, user: updated, message: "Đã cập nhật hồ sơ." });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ success: false, message: "Số điện thoại này đã được tài khoản khác sử dụng." }, { status: 409 });
    }
    console.error("ACCOUNT_PROFILE_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật hồ sơ." }, { status: 500 });
  }
}
