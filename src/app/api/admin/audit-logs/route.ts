import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/lib/admin-api";

export async function GET(request: NextRequest) {
  const admin = await getAdmin(request);
  if (!admin) return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 403 });

  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const [logs, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" }, skip: (page - 1) * 40, take: 40,
      include: { actor: { select: { fullName: true, email: true, role: true } } },
    }),
    prisma.adminAuditLog.count(),
  ]);
  return NextResponse.json({ success: true, logs, total, page, totalPages: Math.ceil(total / 40) });
}
