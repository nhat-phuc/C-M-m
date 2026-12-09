import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createToken } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(72),
});

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập email và mật khẩu hợp lệ." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json(
        { success: false, message: "Email hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, message: "Tài khoản hiện không thể đăng nhập." },
        { status: 403 }
      );
    }

    // Ngày thưởng được tính theo múi giờ Việt Nam.
    const now = new Date();
    const vietnamDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    const startOfDayUtc = new Date(`${vietnamDate}T00:00:00+07:00`);
    const endOfDayUtc = new Date(`${vietnamDate}T00:00:00+07:00`);
    endOfDayUtc.setUTCDate(endOfDayUtc.getUTCDate() + 1);

    const updatedUser = await prisma.$transaction(async (tx) => {
      const bonusKey = `login:${user.id}:${vietnamDate}`;

      const existingBonus = await tx.walletTransaction.findUnique({
        where: { idempotencyKey: bonusKey },
      });

      if (!existingBonus) {
        const balance = await tx.user.update({
          where: { id: user.id },
          data: {
            waterBalance: { increment: 10 },
            totalWaterEarned: { increment: 10 },
            lastLoginAt: now,
          },
          select: { waterBalance: true },
        });

        await tx.walletTransaction.create({
          data: {
            userId: user.id,
            type: "LOGIN_BONUS",
            amount: 10,
            balanceAfter: balance.waterBalance,
            idempotencyKey: bonusKey,
            description: "Thưởng đăng nhập hằng ngày",
          },
        });
      } else {
        await tx.user.update({
          where: { id: user.id },
          data: { lastLoginAt: now },
        });
      }

      return tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: {
          id: true,
          userCode: true,
          fullName: true,
          email: true,
          role: true,
          waterBalance: true,
        },
      });
    });

    const token = await createToken(updatedUser.id, updatedUser.role);

    const response = NextResponse.json({
      success: true,
      message: updatedUser.waterBalance > user.waterBalance
        ? "Đăng nhập thành công! Bạn nhận được 10 giọt nước."
        : "Đăng nhập thành công! Bạn đã nhận thưởng hôm nay.",
      user: updatedUser,
    });

    response.cookies.set("co_mem_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("LOGIN_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể đăng nhập lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
