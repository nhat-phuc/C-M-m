import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/admin-api";

export async function GET(request: NextRequest) {
  const admin = await getAdmin(request);
  if (!admin) return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 403 });

  const q = (request.nextUrl.searchParams.get("q") || "").trim();
  const visibility = request.nextUrl.searchParams.get("visibility");
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const where: any = {
    ...(q ? {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { treeCode: { contains: q, mode: "insensitive" } },
        { owner: { fullName: { contains: q, mode: "insensitive" } } },
        { owner: { email: { contains: q, mode: "insensitive" } } },
      ],
    } : {}),
    ...(visibility === "public" ? { isPublic: true } : {}),
    ...(visibility === "private" ? { isPublic: false } : {}),
  };

  const [trees, total] = await Promise.all([
    prisma.tree.findMany({
      where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * 30, take: 30,
      select: {
        id: true, treeCode: true, name: true, region: true, stage: true,
        waterDrops: true, isPublic: true, isCompleted: true, createdAt: true,
        owner: { select: { id: true, fullName: true, email: true, userCode: true } },
      },
    }),
    prisma.tree.count({ where }),
  ]);

  return NextResponse.json({ success: true, trees, total, page, totalPages: Math.ceil(total / 30) });
}

export async function PATCH(request: NextRequest) {
  const admin = await getAdmin(request);
  if (!admin) return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 403 });

  const body = await request.json();
  if (typeof body.treeId !== "string" || typeof body.isPublic !== "boolean") {
    return NextResponse.json({ success: false, message: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const tree = await prisma.tree.findUnique({ where: { id: body.treeId } });
  if (!tree) return NextResponse.json({ success: false, message: "Không tìm thấy cây." }, { status: 404 });

  const updated = await prisma.tree.update({
    where: { id: tree.id }, data: { isPublic: body.isPublic },
    select: { id: true, treeCode: true, name: true, isPublic: true },
  });

  await prisma.adminAuditLog.create({
    data: {
      actorId: admin.id, action: body.isPublic ? "TREE_MAKE_PUBLIC" : "TREE_HIDE",
      entity: "Tree", entityId: tree.id,
      oldData: { isPublic: tree.isPublic }, newData: { isPublic: body.isPublic },
    },
  });

  return NextResponse.json({ success: true, tree: updated, message: "Đã cập nhật hiển thị cây." });
}
