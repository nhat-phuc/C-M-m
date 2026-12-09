import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function getAdmin(request: NextRequest) {
  const token = request.cookies.get("co_mem_token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;

  return prisma.user.findFirst({
    where: {
      id: payload.sub,
      status: "ACTIVE",
      role: { in: ["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF"] },
    },
    select: { id: true, fullName: true, role: true },
  });
}

export function denied() {
  return NextResponse.json(
    { success: false, message: "Bạn không có quyền thực hiện thao tác này." },
    { status: 403 }
  );
}
