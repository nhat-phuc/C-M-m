import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

const regions = ["NORTH", "CENTRAL", "SOUTH"] as const;

async function getAdmin(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, status: true },
  });

  if (!user || user.status !== "ACTIVE" ||
      !["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(user.role)) return null;
  return user;
}

function validData(data: any, partial = false) {
  if (!data || typeof data !== "object") return false;
  if (!partial || data.name !== undefined) {
    if (typeof data.name !== "string" || data.name.trim().length < 2 ||
        data.name.trim().length > 120) return false;
  }
  if (!partial || data.region !== undefined) {
    if (!regions.includes(data.region)) return false;
  }
  if (!partial || data.imageUrl !== undefined) {
    if (typeof data.imageUrl !== "string") return false;
    try {
      const url = new URL(data.imageUrl);
      if (!["http:", "https:"].includes(url.protocol)) return false;
    } catch { return false; }
  }
  if (data.description !== undefined &&
      data.description !== null && typeof data.description !== "string") return false;
  if (data.isActive !== undefined && typeof data.isActive !== "boolean") return false;
  if (data.sortOrder !== undefined &&
      (!Number.isInteger(data.sortOrder) || data.sortOrder < 0)) return false;
  return true;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json(
      { success: false, message: "Bạn không có quyền quản lý danh mục cây." },
      { status: 403 }
    );

    const species = await prisma.treeSpecies.findMany({
      orderBy: [{ region: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ success: true, species });
  } catch (error) {
    console.error("ADMIN_TREE_SPECIES_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh mục cây." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json(
      { success: false, message: "Bạn không có quyền quản lý danh mục cây." },
      { status: 403 }
    );

    const body = await request.json();
    if (!validData(body)) return NextResponse.json(
      { success: false, message: "Tên cây, khu vực hoặc đường dẫn ảnh không hợp lệ." },
      { status: 400 }
    );

    const species = await prisma.treeSpecies.create({
      data: {
        name: body.name.trim(),
        region: body.region,
        imageUrl: body.imageUrl.trim(),
        description: body.description?.trim() || null,
        isActive: body.isActive ?? true,
        sortOrder: body.sortOrder ?? 0,
      },
    });
    return NextResponse.json(
      { success: true, message: "Đã thêm loại cây.", species },
      { status: 201 }
    );
  } catch (error) {
    console.error("ADMIN_TREE_SPECIES_POST_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể thêm loại cây." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json(
      { success: false, message: "Bạn không có quyền quản lý danh mục cây." },
      { status: 403 }
    );

    const body = await request.json();
    if (typeof body.id !== "string" || !body.id || !validData(body.data, true) ||
        !Object.keys(body.data).length) {
      return NextResponse.json(
        { success: false, message: "Thông tin cập nhật không hợp lệ." },
        { status: 400 }
      );
    }

    const data = { ...body.data };
    if (data.name !== undefined) data.name = data.name.trim();
    if (data.imageUrl !== undefined) data.imageUrl = data.imageUrl.trim();
    if (data.description !== undefined) data.description = data.description?.trim() || null;

    const species = await prisma.treeSpecies.update({
      where: { id: body.id },
      data,
    });
    return NextResponse.json({
      success: true, message: "Đã cập nhật loại cây.", species,
    });
  } catch (error) {
    console.error("ADMIN_TREE_SPECIES_PATCH_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể cập nhật. Hãy kiểm tra loại cây." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json(
      { success: false, message: "Bạn không có quyền quản lý danh mục cây." },
      { status: 403 }
    );

    const body = await request.json();
    if (typeof body.id !== "string" || !body.id) {
      return NextResponse.json(
        { success: false, message: "Thiếu mã loại cây." },
        { status: 400 }
      );
    }

    await prisma.treeSpecies.delete({ where: { id: body.id } });
    return NextResponse.json({ success: true, message: "Đã xóa loại cây." });
  } catch (error) {
    console.error("ADMIN_TREE_SPECIES_DELETE_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể xóa loại cây." },
      { status: 400 }
    );
  }
}
