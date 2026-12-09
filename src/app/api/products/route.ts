import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();

  try {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: {
          status: "ACTIVE",
          OR: [
            { categoryId: null },
            { category: { is: { isActive: true } } },
          ],
        },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          price: true,
          compareAtPrice: true,
          stock: true,
          imageUrl: true,
          isFeatured: true,
          isGreenProgram: true,
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
      prisma.productCategory.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, slug: true },
      }),
    ]);

    return NextResponse.json(
      { success: true, products, categories },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    console.error("PUBLIC_PRODUCTS_GET_ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Không thể tải sản phẩm.",
        ...(process.env.NODE_ENV === "development"
          ? { debug: error instanceof Error ? error.message : String(error) }
          : {}),
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
