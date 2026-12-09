import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

const regions = ["NORTH", "CENTRAL", "SOUTH"] as const;

export async function GET(request: NextRequest) {
  await connection();
  try {
    const region = request.nextUrl.searchParams.get("region") || "";
    if (!regions.includes(region as typeof regions[number])) {
      return NextResponse.json(
        { success: false, message: "Khu vực không hợp lệ." },
        { status: 400 }
      );
    }

    const species = await prisma.treeSpecies.findMany({
      where: { region: region as typeof regions[number], isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true, name: true, region: true,
        description: true, imageUrl: true,
      },
    });

    return NextResponse.json({ success: true, species });
  } catch (error) {
    console.error("TREE_SPECIES_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh sách cây." },
      { status: 500 }
    );
  }
}
