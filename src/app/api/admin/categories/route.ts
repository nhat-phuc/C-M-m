import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { z } from "zod";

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

function makeSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/đ/g, "d").trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().max(1000).nullable().optional(),
  imageUrl: z.string().url().nullable().optional().or(z.literal("")),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ success: false, message: "Không có quyền quản trị." }, { status: 403 });

    const categories = await prisma.productCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    });
    return NextResponse.json({ success: true, categories });
  } catch (error) {
    console.error("ADMIN_CATEGORIES_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải danh mục." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ success: false, message: "Không có quyền quản trị." }, { status: 403 });

    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, message: "Thông tin danh mục không hợp lệ." }, { status: 400 });

    const data = parsed.data;
    const slug = makeSlug(data.slug || data.name);
    if (!slug) return NextResponse.json({ success: false, message: "Slug không hợp lệ." }, { status: 400 });

    const category = await prisma.$transaction(async (tx) => {
      const created = await tx.productCategory.create({
        data: {
          name: data.name, slug, description: data.description || null,
          imageUrl: data.imageUrl || null, sortOrder: data.sortOrder ?? 0,
          isActive: data.isActive ?? true,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: admin.id, action: "CREATE_PRODUCT_CATEGORY",
          entity: "ProductCategory", entityId: created.id,
          newData: { name: created.name, slug: created.slug },
        },
      });
      return created;
    });
    return NextResponse.json({ success: true, message: "Đã tạo danh mục.", category }, { status: 201 });
  } catch (error) {
    console.error("ADMIN_CATEGORIES_POST_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tạo danh mục. Có thể tên hoặc slug đã tồn tại." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ success: false, message: "Không có quyền quản trị." }, { status: 403 });

    const body = await request.json();
    const categoryId = typeof body.categoryId === "string" ? body.categoryId : "";
    const parsed = schema.partial().safeParse(body.data);
    if (!categoryId || !parsed.success || !Object.keys(parsed.data).length) {
      return NextResponse.json({ success: false, message: "Dữ liệu cập nhật không hợp lệ." }, { status: 400 });
    }

    const old = await prisma.productCategory.findUnique({ where: { id: categoryId } });
    if (!old) return NextResponse.json({ success: false, message: "Không tìm thấy danh mục." }, { status: 404 });

    const data = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.productCategory.update({
        where: { id: categoryId },
        data: {
          ...data,
          ...(data.name && !data.slug ? { slug: makeSlug(data.name) } : {}),
          ...(data.slug ? { slug: makeSlug(data.slug) } : {}),
          ...(data.description !== undefined ? { description: data.description || null } : {}),
          ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl || null } : {}),
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: admin.id, action: "UPDATE_PRODUCT_CATEGORY",
          entity: "ProductCategory", entityId: categoryId,
          oldData: { name: old.name, isActive: old.isActive },
          newData: { name: result.name, isActive: result.isActive },
        },
      });
      return result;
    });
    return NextResponse.json({ success: true, message: "Đã cập nhật danh mục.", category: updated });
  } catch (error) {
    console.error("ADMIN_CATEGORIES_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật danh mục. Hãy kiểm tra slug." }, { status: 400 });
  }
}
