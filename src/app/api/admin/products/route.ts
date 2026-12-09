import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { z } from "zod";

const statuses = ["DRAFT", "ACTIVE", "HIDDEN", "ARCHIVED"] as const;

async function getAdmin(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, status: true },
  });

  if (
    !user ||
    user.status !== "ACTIVE" ||
    !["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(user.role)
  ) return null;

  return user;
}

function makeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const productSchema = z.object({
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(220).optional(),
  sku: z.string().trim().max(100).nullable().optional(),
  description: z.string().max(10000).nullable().optional(),
  price: z.number().int().min(0),
  compareAtPrice: z.number().int().min(0).nullable().optional(),
  stock: z.number().int().min(0),
  imageUrl: z.string().url().nullable().optional().or(z.literal("")),
  status: z.enum(statuses).optional(),
  isFeatured: z.boolean().optional(),
  isGreenProgram: z.boolean().optional(),
  categoryId: z.string().nullable().optional(),
});

export async function GET(request: NextRequest) {
  await connection();

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Bạn không có quyền quản lý sản phẩm." },
        { status: 403 }
      );
    }

    const params = request.nextUrl.searchParams;
    const q = (params.get("q") || "").trim().slice(0, 100);
    const status = params.get("status") || "";
    const categoryId = params.get("categoryId") || "";
    const page = Math.max(1, Math.min(10000, Number(params.get("page")) || 1));
    const pageSize = 20;

    if (status && !statuses.includes(status as typeof statuses[number])) {
      return NextResponse.json(
        { success: false, message: "Trạng thái sản phẩm không hợp lệ." },
        { status: 400 }
      );
    }

    const where = {
      ...(status ? { status: status as typeof statuses[number] } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(q ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { slug: { contains: q, mode: "insensitive" as const } },
          { sku: { contains: q, mode: "insensitive" as const } },
        ],
      } : {}),
    };

    const [total, products, categories] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.productCategory.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, slug: true, isActive: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      products,
      categories,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("ADMIN_PRODUCTS_GET_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tải danh sách sản phẩm." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  await connection();

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Bạn không có quyền quản lý sản phẩm." },
        { status: 403 }
      );
    }

    const parsed = productSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Thông tin sản phẩm không hợp lệ.", errors: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.compareAtPrice != null && data.compareAtPrice < data.price) {
      return NextResponse.json(
        { success: false, message: "Giá niêm yết phải lớn hơn hoặc bằng giá bán." },
        { status: 400 }
      );
    }

    const slug = makeSlug(data.slug || data.name);
    if (!slug) {
      return NextResponse.json(
        { success: false, message: "Đường dẫn sản phẩm không hợp lệ." },
        { status: 400 }
      );
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: data.name,
          slug,
          sku: data.sku || null,
          description: data.description || null,
          price: data.price,
          compareAtPrice: data.compareAtPrice ?? null,
          stock: data.stock,
          imageUrl: data.imageUrl || null,
          status: data.status ?? "DRAFT",
          isFeatured: data.isFeatured ?? false,
          isGreenProgram: data.isGreenProgram ?? false,
          categoryId: data.categoryId || null,
        },
        include: { category: true },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: admin.id,
          action: "CREATE_PRODUCT",
          entity: "Product",
          entityId: created.id,
          newData: {
            name: created.name,
            slug: created.slug,
            price: created.price,
            stock: created.stock,
            status: created.status,
            isGreenProgram: created.isGreenProgram,
          },
        },
      });

      return created;
    });

    return NextResponse.json(
      { success: true, message: "Đã tạo sản phẩm.", product },
      { status: 201 }
    );
  } catch (error) {
    console.error("ADMIN_PRODUCTS_POST_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể tạo sản phẩm. Hãy kiểm tra SKU, slug và danh mục." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  await connection();

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Bạn không có quyền quản lý sản phẩm." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const productId = typeof body.productId === "string" ? body.productId : "";

    if (!productId) {
      return NextResponse.json(
        { success: false, message: "Thiếu mã sản phẩm." },
        { status: 400 }
      );
    }

    const parsed = productSchema.partial().safeParse(body.data);
    if (!parsed.success || !Object.keys(parsed.data || {}).length) {
      return NextResponse.json(
        { success: false, message: "Dữ liệu cập nhật không hợp lệ." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.compareAtPrice != null && data.price != null && data.compareAtPrice < data.price) {
      return NextResponse.json(
        { success: false, message: "Giá niêm yết phải lớn hơn hoặc bằng giá bán." },
        { status: 400 }
      );
    }

    const oldProduct = await prisma.product.findUnique({ where: { id: productId } });
    if (!oldProduct) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy sản phẩm." },
        { status: 404 }
      );
    }

    const updateData = {
      ...data,
      ...(data.name && !data.slug ? { slug: makeSlug(data.name) } : {}),
      ...(data.slug ? { slug: makeSlug(data.slug) } : {}),
      ...(data.sku !== undefined ? { sku: data.sku || null } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
      ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl || null } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId || null } : {}),
    };

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.product.update({
        where: { id: productId },
        data: updateData,
        include: { category: true },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: admin.id,
          action: "UPDATE_PRODUCT",
          entity: "Product",
          entityId: productId,
          oldData: {
            name: oldProduct.name,
            price: oldProduct.price,
            stock: oldProduct.stock,
            status: oldProduct.status,
            isGreenProgram: oldProduct.isGreenProgram,
          },
          newData: {
            name: result.name,
            price: result.price,
            stock: result.stock,
            status: result.status,
            isGreenProgram: result.isGreenProgram,
          },
        },
      });

      return result;
    });

    return NextResponse.json({
      success: true,
      message: "Đã cập nhật sản phẩm.",
      product: updated,
    });
  } catch (error) {
    console.error("ADMIN_PRODUCTS_PATCH_ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Không thể cập nhật sản phẩm. Hãy kiểm tra dữ liệu và slug." },
      { status: 400 }
    );
  }
}
