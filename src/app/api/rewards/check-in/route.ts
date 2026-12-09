import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

const REWARD_AMOUNT = 5;
const TIME_ZONE = "Asia/Ho_Chi_Minh";

function getVietnamDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("co_mem_token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      fullName: true,
      waterBalance: true,
      status: true,
    },
  });

  if (!user || user.status !== "ACTIVE") return null;

  return user;
}

function isUniqueError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

// Kiểm tra trạng thái điểm danh hôm nay
export async function GET() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Vui lòng đăng nhập." },
        { status: 401 }
      );
    }

    const today = getVietnamDate();
    const checkInDate = new Date(`${today}T00:00:00.000Z`);

    const checkIn = await prisma.dailyCheckIn.findUnique({
      where: {
        userId_checkInDate: {
          userId: user.id,
          checkInDate,
        },
      },
    });

    return NextResponse.json({
      success: true,
      checkedIn: Boolean(checkIn),
      rewardAmount: REWARD_AMOUNT,
      waterBalance: user.waterBalance,
      date: today,
    });
  } catch (error) {
    console.error("CHECK_IN_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể kiểm tra điểm danh." },
      { status: 500 }
    );
  }
}

// Điểm danh và nhận 5 giọt nước
export async function POST(_request: NextRequest) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Vui lòng đăng nhập." },
        { status: 401 }
      );
    }

    const today = getVietnamDate();
    const checkInDate = new Date(`${today}T00:00:00.000Z`);
    const idempotencyKey = `daily-checkin:${user.id}:${today}`;

    try {
      const result = await prisma.$transaction(async (tx) => {
        // Tạo bản ghi trước để khóa quyền nhận thưởng trong ngày.
        await tx.dailyCheckIn.create({
          data: {
            userId: user.id,
            checkInDate,
            rewardAmount: REWARD_AMOUNT,
          },
        });

        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: {
            waterBalance: { increment: REWARD_AMOUNT },
            totalWaterEarned: { increment: REWARD_AMOUNT },
          },
          select: {
            waterBalance: true,
          },
        });

        await tx.walletTransaction.create({
          data: {
            userId: user.id,
            type: "DAILY_CHECKIN",
            amount: REWARD_AMOUNT,
            balanceAfter: updatedUser.waterBalance,
            idempotencyKey,
            referenceType: "DAILY_CHECKIN",
            referenceId: today,
            description: `Thưởng điểm danh ngày ${today}`,
          },
        });

        return updatedUser;
      });

      return NextResponse.json({
        success: true,
        alreadyCheckedIn: false,
        rewardAmount: REWARD_AMOUNT,
        waterBalance: result.waterBalance,
        date: today,
        message: `Điểm danh thành công! Bạn nhận được ${REWARD_AMOUNT} giọt nước.`,
      });
    } catch (error) {
      if (isUniqueError(error)) {
        const currentUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { waterBalance: true },
        });

        return NextResponse.json({
          success: true,
          alreadyCheckedIn: true,
          rewardAmount: 0,
          waterBalance: currentUser?.waterBalance ?? 0,
          date: today,
          message: "Bạn đã điểm danh hôm nay rồi.",
        });
      }

      throw error;
    }
  } catch (error) {
    console.error("CHECK_IN_POST_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Điểm danh thất bại. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
