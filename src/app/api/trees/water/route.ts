import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

async function getUser(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  return prisma.user.findFirst({
    where: { id: payload.sub, status: "ACTIVE" },
    select: { id: true, waterBalance: true },
  });
}

function getStage(waterDrops: number) {
  if (waterDrops >= 300) return "COMPLETE";
  if (waterDrops >= 150) return "GROWING";
  if (waterDrops >= 50) return "SAPLING";
  return "SEED";
}

function getVietnamDayRange() {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const start = new Date(`${date}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

function isPrismaError(error: unknown, code: string) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Vui lòng đăng nhập." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const treeId = typeof body.treeId === "string" ? body.treeId : "";
    const amount = Number(body.amount);
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 200) : "";
    const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey : "";

    if (!treeId || !Number.isInteger(amount) || amount < 1 || amount > 100) {
      return NextResponse.json(
        { success: false, message: "Mỗi lần tưới phải từ 1 đến 100 giọt nước." },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z0-9-]{16,80}$/.test(idempotencyKey)) {
      return NextResponse.json(
        { success: false, message: "Mã giao dịch không hợp lệ." },
        { status: 400 }
      );
    }

    const previous = await prisma.walletTransaction.findUnique({
      where: { idempotencyKey },
      select: { userId: true, amount: true, balanceAfter: true, treeId: true },
    });

    if (previous) {
      if (previous.userId !== user.id || previous.treeId !== treeId || previous.amount !== -amount) {
        return NextResponse.json(
          { success: false, message: "Mã giao dịch đã được sử dụng." },
          { status: 409 }
        );
      }

      const currentTree = await prisma.tree.findUnique({
        where: { id: treeId },
        select: { waterDrops: true, stage: true },
      });

      return NextResponse.json({
        success: true,
        alreadyProcessed: true,
        waterBalance: (await prisma.user.findUnique({
          where: { id: user.id },
          select: { waterBalance: true },
        }))?.waterBalance ?? previous.balanceAfter,
        tree: currentTree,
        message: "Giao dịch này đã được xử lý trước đó.",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const tree = await tx.tree.findUnique({
        where: { id: treeId },
        select: {
          id: true,
          userId: true,
          name: true,
          isPublic: true,
          waterDrops: true,
          isCompleted: true,
        },
      });

      if (!tree || (!tree.isPublic && tree.userId !== user.id)) {
        throw new Error("TREE_NOT_FOUND");
      }

      if (tree.userId !== user.id) {
        // Cho phép tưới mọi cây công khai, không yêu cầu kết bạn.
        // Mỗi lần tưới cây người khác cố định 5 giọt.
        if (amount !== 5) throw new Error("FRIEND_WATER_AMOUNT");

        const { start, end } = getVietnamDayRange();
        const alreadyWatered = await tx.treeWatering.findFirst({
          where: {
            senderId: user.id,
            createdAt: { gte: start, lt: end },
            tree: { userId: tree.userId },
          },
          select: { id: true },
        });

        if (alreadyWatered) throw new Error("FRIEND_WATERED_TODAY");
      }

      if (tree.isCompleted || tree.waterDrops >= 300) {
        throw new Error("TREE_COMPLETED");
      }

      const debit = await tx.user.updateMany({
        where: {
          id: user.id,
          status: "ACTIVE",
          waterBalance: { gte: amount },
        },
        data: { waterBalance: { decrement: amount } },
      });

      if (debit.count !== 1) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const newWaterDrops = tree.waterDrops + amount;
      const newStage = getStage(newWaterDrops);
      const completed = newWaterDrops >= 300;

      const updatedTree = await tx.tree.update({
        where: { id: tree.id },
        data: {
          waterDrops: { increment: amount },
          stage: newStage,
          isCompleted: completed,
          ...(completed ? { completedAt: new Date() } : {}),
        },
        select: {
          id: true,
          name: true,
          treeCode: true,
          waterDrops: true,
          stage: true,
          isCompleted: true,
        },
      });

      const updatedUser = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { waterBalance: true },
      });

      await tx.treeWatering.create({
        data: {
          senderId: user.id,
          treeId: tree.id,
          amount,
          message: message || null,
        },
      });

      await tx.walletTransaction.create({
        data: {
          userId: user.id,
          treeId: tree.id,
          type: "WATER_SENT",
          amount: -amount,
          balanceAfter: updatedUser.waterBalance,
          idempotencyKey,
          referenceType: "TREE_WATERING",
          referenceId: tree.id,
          description: `Tưới ${amount} giọt nước cho cây ${tree.name}`,
        },
      });

      if (tree.userId !== user.id) {
        await tx.notification.create({
          data: {
            userId: tree.userId,
            title: "Cây của bạn vừa được tưới nước",
            message: `${amount} giọt nước đã được gửi đến cây ${tree.name}.`,
            type: "TREE_WATERING",
            link: "/cay-cua-toi",
          },
        });
      }

      return {
        waterBalance: updatedUser.waterBalance,
        tree: updatedTree,
      };
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });

    return NextResponse.json({
      success: true,
      alreadyProcessed: false,
      ...result,
      message: `Đã tưới ${amount} giọt nước thành công!`,
    });
  } catch (error) {
    if (error instanceof Error) {
      const messages: Record<string, { message: string; status: number }> = {
        TREE_NOT_FOUND: { message: "Không tìm thấy cây hoặc cây không cho phép tưới công khai.", status: 404 },
        TREE_COMPLETED: { message: "Cây đã đạt giai đoạn trưởng thành, không thể tưới thêm.", status: 400 },
        NOT_FRIEND: { message: "Bạn chỉ có thể tưới cây của mình hoặc cây của bạn bè đã kết nối.", status: 403 },
        FRIEND_WATER_AMOUNT: { message: "Mỗi lần tưới cây bạn bè cố định 5 giọt nước.", status: 400 },
        FRIEND_WATERED_TODAY: { message: "Hôm nay bạn đã tưới cây của người bạn này rồi. Hãy quay lại vào ngày mai nhé!", status: 429 },
        INSUFFICIENT_BALANCE: { message: "Số dư giọt nước không đủ.", status: 400 },
      };

      const known = messages[error.message];
      if (known) {
        return NextResponse.json(
          { success: false, message: known.message },
          { status: known.status }
        );
      }
    }

    if (isPrismaError(error, "P2002")) {
      return NextResponse.json(
        { success: false, message: "Giao dịch đã được xử lý. Vui lòng tải lại dữ liệu." },
        { status: 409 }
      );
    }

    if (isPrismaError(error, "P2034")) {
      return NextResponse.json(
        { success: false, message: "Có giao dịch đồng thời. Vui lòng thử lại." },
        { status: 409 }
      );
    }

    console.error("TREE_WATER_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tưới cây. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
