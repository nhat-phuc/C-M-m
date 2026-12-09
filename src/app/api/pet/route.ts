import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

const COST = 5;

async function getUser() {
  const store = await cookies();
  const token = store.get("co_mem_token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;
  return prisma.user.findFirst({
    where: { id: payload.sub, status: "ACTIVE" },
    select: { id: true, waterBalance: true },
  });
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });

    const pet = await prisma.pet.findUnique({ where: { userId: user.id } });
    return NextResponse.json({
      success: true,
      pet: pet ?? { happiness: 70, energy: 70, growth: 0, careCount: 0, lastCareAt: null },
      waterBalance: user.waterBalance,
    });
  } catch (error) {
    console.error("PET_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải thú cưng." }, { status: 500 });
  }
}

export async function POST() {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });

    const result = await prisma.$transaction(async (tx) => {
      const debit = await tx.user.updateMany({
        where: { id: user.id, waterBalance: { gte: COST } },
        data: { waterBalance: { decrement: COST } },
      });

      if (debit.count !== 1) throw new Error("NOT_ENOUGH_WATER");

      const current = await tx.pet.findUnique({ where: { userId: user.id } });
      const happiness = Math.min(100, (current?.happiness ?? 70) + 15);
      const energy = Math.min(100, (current?.energy ?? 70) + 10);
      const growth = (current?.growth ?? 0) + 1;

      const pet = await tx.pet.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          happiness,
          energy,
          growth,
          careCount: 1,
          lastCareAt: new Date(),
        },
        update: {
          happiness,
          energy,
          growth,
          careCount: { increment: 1 },
          lastCareAt: new Date(),
        },
      });

      const updatedUser = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { waterBalance: true },
      });

      await tx.walletTransaction.create({
        data: {
          userId: user.id,
          type: "ADMIN_ADJUSTMENT",
          amount: -COST,
          balanceAfter: updatedUser.waterBalance,
          referenceType: "PET_CARE",
          referenceId: pet.id,
          description: "Chăm sóc Bé Cỏ Mềm",
        },
      });

      return { pet, waterBalance: updatedUser.waterBalance };
    });

    return NextResponse.json({
      success: true,
      ...result,
      message: "Bé Cỏ Mềm vui lắm! Cảm ơn bạn đã chăm sóc bé.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_ENOUGH_WATER") {
      return NextResponse.json({ success: false, message: "Bạn cần ít nhất 5 giọt nước để chăm sóc bé." }, { status: 400 });
    }
    console.error("PET_CARE_ERROR:", error);
    return NextResponse.json({ success: false, message: "Chưa thể chăm sóc bé. Vui lòng thử lại." }, { status: 500 });
  }
}
