import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createToken } from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(72),
  phone: z.string().trim().min(9).max(15).optional().or(z.literal("")),
});

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Thông tin đăng ký không hợp lệ.", errors: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const fullName = parsed.data.fullName;
    const email = parsed.data.email.toLowerCase();
    const password = parsed.data.password;
    const phone = parsed.data.phone || null;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          ...(phone ? [{ phone }] : []),
        ],
      },
      select: { email: true, phone: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: existing.email === email
            ? "Email này đã được sử dụng."
            : "Số điện thoại này đã được sử dụng.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userCode = `COMEM${randomBytes(5).toString("hex").toUpperCase()}`;

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          userCode,
          email,
          passwordHash,
          fullName,
          phone,
          waterBalance: 10,
          totalWaterEarned: 10,
        },
      });

      await tx.walletTransaction.create({
        data: {
          userId: createdUser.id,
          type: "REGISTER_BONUS",
          amount: 10,
          balanceAfter: 10,
          idempotencyKey: `register:${createdUser.id}`,
          description: "Thưởng 10 giọt nước khi đăng ký tài khoản",
        },
      });

      return createdUser;
    });

    const token = await createToken(user.id, user.role);
    const response = NextResponse.json(
      {
        success: true,
        message: "Đăng ký tài khoản thành công. Bạn nhận được 10 giọt nước!",
        user: {
          id: user.id,
          userCode: user.userCode,
          fullName: user.fullName,
          email: user.email,
          waterBalance: user.waterBalance,
          role: user.role,
        },
      },
      { status: 201 }
    );

    response.cookies.set("co_mem_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("REGISTER_ERROR:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { success: false, message: "Email, số điện thoại hoặc mã người dùng đã tồn tại." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Không thể đăng ký lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
