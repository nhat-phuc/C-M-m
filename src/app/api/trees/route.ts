import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

async function getUser(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;
  return prisma.user.findFirst({
    where: { id: payload.sub, status: "ACTIVE" },
    select: { id: true },
  });
}

function getStage(waterDrops: number) {
  if (waterDrops >= 300) return "COMPLETE";
  if (waterDrops >= 150) return "GROWING";
  if (waterDrops >= 50) return "SAPLING";
  return "SEED";
}

export async function GET(request: NextRequest) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json(
      { success: false, message: "Vui lòng đăng nhập." }, { status: 401 }
    );

    const trees = await prisma.tree.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, treeCode: true, name: true, region: true,
        type: true, stage: true, waterDrops: true, isPublic: true,
        isCompleted: true, plantedAt: true, completedAt: true, createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      trees: trees.map((tree) => ({
        ...tree,
        progress: Math.min(100, Math.round((tree.waterDrops / 300) * 100)),
      })),
    });
  } catch (error) {
    console.error("TREES_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh sách cây." }, { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUser(request);
    if (!user) return NextResponse.json(
      { success: false, message: "Vui lòng đăng nhập để trồng cây." },
      { status: 401 }
    );

    const body = await request.json();
    const speciesId = typeof body.speciesId === "string" ? body.speciesId : "";
    const region = body.region;

    if (!speciesId || !["NORTH", "CENTRAL", "SOUTH"].includes(region)) {
      return NextResponse.json(
        { success: false, message: "Vui lòng chọn khu vực và loại cây." },
        { status: 400 }
      );
    }

    const species = await prisma.treeSpecies.findFirst({
      where: {
        id: speciesId,
        region,
        isActive: true,
      },
      select: { id: true, name: true },
    });

    if (!species) return NextResponse.json(
      { success: false, message: "Loại cây không tồn tại hoặc không thuộc khu vực đã chọn." },
      { status: 400 }
    );

    const tree = await prisma.tree.create({
      data: {
        treeCode: `COMEM-${randomBytes(5).toString("hex").toUpperCase()}`,
        userId: user.id,
        name: species.name,
        region,
        type: "VIRTUAL",
        stage: getStage(0),
        waterDrops: 0,
        isPublic: true,
      },
      select: {
        id: true, treeCode: true, name: true, region: true,
        type: true, stage: true, waterDrops: true, createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      tree,
      message: "Tạo cây thành công! Hãy bắt đầu chăm sóc cây của bạn.",
    }, { status: 201 });
  } catch (error) {
    console.error("TREE_CREATE_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tạo cây. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
