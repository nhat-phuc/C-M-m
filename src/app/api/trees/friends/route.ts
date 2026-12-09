import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";


export async function GET(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  try {
    if (!token) {
      return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload?.sub) {
      return NextResponse.json({ success: false, message: "Phiên đăng nhập không hợp lệ." }, { status: 401 });
    }

    const user = await prisma.user.findFirst({
      where: { id: payload.sub, status: "ACTIVE" },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ success: false, message: "Tài khoản không hợp lệ." }, { status: 401 });
    }

    const friendships = await prisma.friendRequest.findMany({
      where: {
        status: "ACCEPTED",
        OR: [
          { senderId: user.id },
          { receiverId: user.id },
        ],
      },
      select: { senderId: true, receiverId: true },
    });

    const friendIds = [...new Set(friendships.map((item) =>
      item.senderId === user.id ? item.receiverId : item.senderId
    ))];

    if (friendIds.length === 0) {
      return NextResponse.json({ success: true, trees: [] }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const trees = await prisma.tree.findMany({
      where: {
        userId: { in: friendIds },
        isPublic: true,
        isCompleted: false,
        waterDrops: { lt: 300 },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        treeCode: true,
        name: true,
        region: true,
        stage: true,
        waterDrops: true,
        isCompleted: true,
        owner: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            userCode: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      trees: trees.map((tree) => ({
        ...tree,
        progress: Math.min(100, Math.round((tree.waterDrops / 300) * 100)),
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("FRIEND_TREES_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải cây của bạn bè." },
      { status: 500 }
    );
  }
}
