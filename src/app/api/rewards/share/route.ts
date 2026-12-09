import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

const REWARD_AMOUNT = 15;
const IDEMPOTENCY_PREFIX = "share-reward";

async function getUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("co_mem_token")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  return prisma.user.findFirst({
    where: { id: payload.sub, status: "ACTIVE" },
    select: { id: true, waterBalance: true },
  });
}

function isUniqueError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const transaction = await prisma.walletTransaction.findUnique({
      where: { idempotencyKey: `${IDEMPOTENCY_PREFIX}:${user.id}:campaign-v1` },
      select: { id: true, amount: true, createdAt: true },
    });

    return NextResponse.json({
      success: true,
      rewarded: Boolean(transaction),
      rewardAmount: REWARD_AMOUNT,
      waterBalance: user.waterBalance,
      rewardedAt: transaction?.createdAt ?? null,
    });
  } catch (error) {
    console.error("SHARE_REWARD_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể kiểm tra nhiệm vụ." }, { status: 500 });
  }
}

export async function POST() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const idempotencyKey = `${IDEMPOTENCY_PREFIX}:${user.id}:campaign-v1`;

    try {
      const result = await prisma.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: {
            waterBalance: { increment: REWARD_AMOUNT },
            totalWaterEarned: { increment: REWARD_AMOUNT },
          },
          select: { waterBalance: true },
        });

        await tx.walletTransaction.create({
          data: {
            userId: user.id,
            type: "SHARE_REWARD",
            amount: REWARD_AMOUNT,
            balanceAfter: updatedUser.waterBalance,
            idempotencyKey,
            referenceType: "SHARE_CAMPAIGN",
            referenceId: "homepage-campaign-v1",
            description: "Thưởng chia sẻ bài viết chiến dịch Cỏ Mềm",
          },
        });

        return updatedUser;
      });

      return NextResponse.json({
        success: true,
        rewarded: true,
        alreadyRewarded: false,
        rewardAmount: REWARD_AMOUNT,
        waterBalance: result.waterBalance,
        message: `Bạn nhận được ${REWARD_AMOUNT} giọt nước. Cảm ơn bạn đã lan tỏa hành trình xanh!`,
      });
    } catch (error) {
      if (isUniqueError(error)) {
        const currentUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { waterBalance: true },
        });

        return NextResponse.json({
          success: true,
          rewarded: true,
          alreadyRewarded: true,
          rewardAmount: 0,
          waterBalance: currentUser?.waterBalance ?? 0,
          message: "Bạn đã nhận thưởng chia sẻ nhiệm vụ này rồi.",
        });
      }
      throw error;
    }
  } catch (error) {
    console.error("SHARE_REWARD_POST_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể nhận thưởng. Vui lòng thử lại." }, { status: 500 });
  }
}
