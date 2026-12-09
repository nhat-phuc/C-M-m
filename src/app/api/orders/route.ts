import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { z } from "zod";
import { PaymentMethod } from "@prisma/client";

async function getUser(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;
  return prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, status: true },
  });
}

const orderSchema = z.object({
  recipientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(9).max(20),
  address: z.string().trim().min(8).max(500),
  notes: z.string().max(1000).optional(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1).max(50),
  })).min(1).max(30),
});

export async function GET(request: NextRequest) {
  await connection();
  try {
    const user = await getUser(request);
    if (!user || user.status !== "ACTIVE") {
      return NextResponse.json({ success: false, message: "Vui lòng đăng nhập để xem đơn hàng." }, { status: 401 });
    }
    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: { items: true, payments: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ success: true, orders });
  } catch (error) {
    console.error("USER_ORDERS_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải đơn hàng." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  await connection();
  try {
    const user = await getUser(request);
    if (!user || user.status !== "ACTIVE") {
      return NextResponse.json({ success: false, message: "Vui lòng đăng nhập trước khi đặt hàng." }, { status: 401 });
    }

    const parsed = orderSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: "Thông tin đặt hàng chưa hợp lệ." }, { status: 400 });
    }

    const input = parsed.data;
    const quantities = new Map<string, number>();
    for (const item of input.items) {
      quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    }

    const order = await prisma.$transaction(async (tx) => {
      const ids = [...quantities.keys()];
      const products = await tx.product.findMany({
        where: { id: { in: ids }, status: "ACTIVE" },
        select: { id: true, name: true, sku: true, imageUrl: true, price: true, stock: true },
      });
      if (products.length !== ids.length) throw new Error("Một hoặc nhiều sản phẩm không còn kinh doanh.");

      const snapshots = products.map((product) => {
        const quantity = quantities.get(product.id)!;
        if (product.stock < quantity) throw new Error(`Sản phẩm "${product.name}" không đủ tồn kho.`);
        return {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          imageUrl: product.imageUrl,
          unitPrice: product.price,
          quantity,
          lineTotal: product.price * quantity,
        };
      });

      for (const item of snapshots) {
        const changed = await tx.product.updateMany({
          where: { id: item.productId, status: "ACTIVE", stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (changed.count !== 1) throw new Error(`Sản phẩm "${item.productName}" vừa hết hàng hoặc không đủ số lượng.`);
      }

      const subtotal = snapshots.reduce((sum, item) => sum + item.lineTotal, 0);
      const orderCode = `CM-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      return tx.order.create({
        data: {
          orderCode, userId: user.id, subtotal, shippingFee: 0, total: subtotal,
          recipientName: input.recipientName, phone: input.phone,
          address: input.address, notes: input.notes || null,
          items: { create: snapshots },
          payments: { create: { method: input.paymentMethod, amount: subtotal, status: "PENDING" } },
        },
        include: { items: true, payments: true },
      });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      message: "Đặt hàng thành công. Đơn hàng đang chờ xác nhận.",
      order,
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể tạo đơn hàng.";
    console.error("CREATE_ORDER_ERROR:", error);
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
