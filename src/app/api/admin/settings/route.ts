import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/admin-api";

const allowedKeys = [
  "site_name", "site_description", "contact_email",
  "contact_phone", "facebook_url", "shipping_fee",
];

export async function GET(request: NextRequest) {
  const admin = await getAdmin(request);
  if (!admin) return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 403 });

  const settings = await prisma.siteSetting.findMany({
    where: { key: { in: allowedKeys } }, orderBy: { key: "asc" },
  });
  return NextResponse.json({ success: true, settings, allowedKeys });
}

export async function PATCH(request: NextRequest) {
  const admin = await getAdmin(request);
  if (!admin) return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 403 });

  const body = await request.json();
  if (!allowedKeys.includes(body.key) || typeof body.value !== "string" || body.value.length > 2000) {
    return NextResponse.json({ success: false, message: "Khóa hoặc giá trị cài đặt không hợp lệ." }, { status: 400 });
  }

  const old = await prisma.siteSetting.findUnique({ where: { key: body.key } });
  const setting = await prisma.siteSetting.upsert({
    where: { key: body.key },
    create: { key: body.key, value: body.value },
    update: { value: body.value },
  });

  await prisma.adminAuditLog.create({
    data: {
      actorId: admin.id, action: "SITE_SETTING_UPDATE",
      entity: "SiteSetting", entityId: setting.id,
      oldData: { value: old?.value ?? null }, newData: { value: setting.value },
    },
  });
  return NextResponse.json({ success: true, setting, message: "Đã lưu cài đặt." });
}
