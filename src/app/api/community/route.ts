import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [trees, leaderboard, species] = await Promise.all([
      prisma.tree.findMany({
        where: {
          isPublic: true,
          owner: { status: "ACTIVE" },
        },
        orderBy: { updatedAt: "desc" },
        take: 12,
        select: {
          id: true,
          treeCode: true,
          name: true,
          region: true,
          stage: true,
          waterDrops: true,
          isCompleted: true,
          updatedAt: true,
          owner: {
            select: {
              id: true,
              fullName: true,
              userCode: true,
              avatarUrl: true,
            },
          },
        },
      }),
      prisma.user.findMany({
        where: { status: "ACTIVE", role: "USER" },
        orderBy: [
          { totalWaterEarned: "desc" },
          { createdAt: "asc" },
        ],
        take: 10,
        select: {
          id: true,
          fullName: true,
          userCode: true,
          avatarUrl: true,
          totalWaterEarned: true,
        },
      }),
      prisma.treeSpecies.findMany({
        where: { isActive: true },
        select: { name: true, region: true, imageUrl: true },
      }),
    ]);

    const speciesImages = new Map(
      species.map((item) => [`${item.region}:${item.name}`, item.imageUrl])
    );

    return NextResponse.json({
      success: true,
      trees: trees.map((tree) => ({
        ...tree,
        imageUrl: speciesImages.get(`${tree.region}:${tree.name}`) || null,
        progress: Math.min(100, Math.round((tree.waterDrops / 300) * 100)),
      })),
      leaderboard: leaderboard.map((member, index) => ({
        ...member,
        rank: index + 1,
      })),
    }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("COMMUNITY_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải dữ liệu cộng đồng." },
      { status: 500 }
    );
  }
}
