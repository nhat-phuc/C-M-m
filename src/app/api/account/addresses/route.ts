import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAccountUser } from "@/lib/account-api";
import { z } from "zod";

const schema = z.object({
  recipient: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(9).max(20),
  province: z.string().trim().min(1).max(120),
  district: z.string().trim().min(1).max(120),
  ward: z.string().trim().min(1).max(120),
  street: z.string().trim().min(2).max(250),
  isDefault: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  await connection();
  try {
    const user = await getAccountUser(request);
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ success: true, addresses });
  } catch (error) {
    console.error("ACCOUNT_ADDRESSES_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải địa chỉ." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  await connection();
  try {
    const user = await getAccountUser(request);
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, message: "Vui lòng nhập đầy đủ thông tin địa chỉ." }, { status: 400 });

    const address = await prisma.$transaction(async (tx) => {
      const count = await tx.address.count({ where: { userId: user.id } });
      const makeDefault = parsed.data.isDefault === true || count === 0;
      if (makeDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
      return tx.address.create({
        data: { ...parsed.data, isDefault: makeDefault, userId: user.id },
      });
    });
    return NextResponse.json({ success: true, address, message: "Đã thêm địa chỉ." }, { status: 201 });
  } catch (error) {
    console.error("ACCOUNT_ADDRESS_POST_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể thêm địa chỉ." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  await connection();
  try {
    const user = await getAccountUser(request);
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    const body = await request.json();
    if (typeof body.id !== "string") return NextResponse.json({ success: false, message: "Thiếu mã địa chỉ." }, { status: 400 });

    const existing = await prisma.address.findFirst({ where: { id: body.id, userId: user.id } });
    if (!existing) return NextResponse.json({ success: false, message: "Không tìm thấy địa chỉ." }, { status: 404 });

    const updated = await prisma.$transaction(async (tx) => {
      await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
      return tx.address.update({ where: { id: existing.id }, data: { isDefault: true } });
    });
    return NextResponse.json({ success: true, address: updated, message: "Đã đặt làm địa chỉ mặc định." });
  } catch (error) {
    console.error("ACCOUNT_ADDRESS_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật địa chỉ." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  await connection();
  try {
    const user = await getAccountUser(request);
    if (!user) return NextResponse.json({ success: false, message: "Vui lòng đăng nhập." }, { status: 401 });
    const body = await request.json();
    if (typeof body.id !== "string") return NextResponse.json({ success: false, message: "Thiếu mã địa chỉ." }, { status: 400 });

    const existing = await prisma.address.findFirst({ where: { id: body.id, userId: user.id } });
    if (!existing) return NextResponse.json({ success: false, message: "Không tìm thấy địa chỉ." }, { status: 404 });
    await prisma.address.delete({ where: { id: existing.id } });

    if (existing.isDefault) {
      const next = await prisma.address.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
      if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
    return NextResponse.json({ success: true, message: "Đã xóa địa chỉ." });
  } catch (error) {
    console.error("ACCOUNT_ADDRESS_DELETE_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể xóa địa chỉ." }, { status: 500 });
  }
}
