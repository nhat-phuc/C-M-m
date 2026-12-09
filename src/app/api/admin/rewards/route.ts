import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/admin-api";

const defaults = [
  { code: "REGISTER_BONUS", name: "Thưởng đăng ký", amount: 10, description: "Thưởng một lần khi tạo tài khoản." },
  { code: "DAILY_CHECKIN", name: "Điểm danh hằng ngày", amount: 5, description: "Thưởng điểm danh mỗi ngày." },
  { code: "SHARE_REWARD", name: "Chia sẻ", amount: 15, description: "Thưởng nhiệm vụ chia sẻ." },
  { code: "GREEN_PURCHASE", name: "Mua sản phẩm chương trình xanh", amount: 30, description: "Thưởng khi mua sản phẩm thuộc chương trình xanh." },
];

export async function GET(request: NextRequest) {
  const admin = await getAdmin(request);
  if (!admin) return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 403 });

  for (const item of defaults) {
    await prisma.rewardPolicy.upsert({
      where: { code: item.code },
      create: item,
      update: {},
    });
  }

  const policies = await prisma.rewardPolicy.findMany({ orderBy: { code: "asc" } });
  return NextResponse.json({ success: true, policies });
}

export async function PATCH(request: NextRequest) {
  const admin = await getAdmin(request);
  if (!admin) return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 403 });

  const body = await request.json();
  if (typeof body.id !== "string" || !Number.isInteger(body.amount) || body.amount < 0 || body.amount > 100000 ||
      typeof body.isEnabled !== "boolean") {
    return NextResponse.json({ success: false, message: "Mức thưởng hoặc trạng thái không hợp lệ." }, { status: 400 });
  }

  const old = await prisma.rewardPolicy.findUnique({ where: { id: body.id } });
  if (!old) return NextResponse.json({ success: false, message: "Không tìm thấy chính sách." }, { status: 404 });

  const policy = await prisma.rewardPolicy.update({
    where: { id: body.id },
    data: { amount: body.amount, isEnabled: body.isEnabled },
  });

  await prisma.adminAuditLog.create({
    data: {
      actorId: admin.id, action: "REWARD_POLICY_UPDATE",
      entity: "RewardPolicy", entityId: policy.id,
      oldData: { amount: old.amount, isEnabled: old.isEnabled },
      newData: { amount: policy.amount, isEnabled: policy.isEnabled },
    },
  });

  return NextResponse.json({ success: true, policy, message: "Đã lưu chính sách thưởng." });
}
