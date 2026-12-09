import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

const roles = ["SUPER_ADMIN", "ADMIN", "MANAGER", "STAFF", "USER"];
const statuses = ["ACTIVE", "INACTIVE", "BANNED"];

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
      !["SUPER_ADMIN", "ADMIN"].includes(user.role)) return null;

  return user;
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json({ success: false, message: "Không có quyền quản trị." }, { status: 403 });
    }

    const params = request.nextUrl.searchParams;
    const q = (params.get("q") || "").trim().slice(0, 100);
    const role = params.get("role") || "";
    const status = params.get("status") || "";
    const page = Math.max(1, Math.min(10000, Number(params.get("page")) || 1));
    const pageSize = 20;

    if (role && !roles.includes(role)) {
      return NextResponse.json({ success: false, message: "Vai trò không hợp lệ." }, { status: 400 });
    }
    if (status && !statuses.includes(status)) {
      return NextResponse.json({ success: false, message: "Trạng thái không hợp lệ." }, { status: 400 });
    }

    const where = {
      ...(role ? { role: role as "SUPER_ADMIN" | "ADMIN" | "MANAGER" | "STAFF" | "USER" } : {}),
      ...(status ? { status: status as "ACTIVE" | "INACTIVE" | "BANNED" } : {}),
      ...(q ? {
        OR: [
          { fullName: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
          { userCode: { contains: q, mode: "insensitive" as const } },
        ],
      } : {}),
    };

    const [total, members] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true, userCode: true, fullName: true, email: true,
          phone: true, role: true, status: true, waterBalance: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      members,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    });
  } catch (error) {
    console.error("ADMIN_MEMBERS_GET_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể tải danh sách thành viên." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  await connection();

  try {
    const admin = await getAdmin(request);
    if (!admin) {
      return NextResponse.json({ success: false, message: "Không có quyền quản trị." }, { status: 403 });
    }

    const body = await request.json();
    const memberId = typeof body.memberId === "string" ? body.memberId : "";
    const action = body.action;
    if (!memberId || !["status", "role"].includes(action)) {
      return NextResponse.json({ success: false, message: "Dữ liệu cập nhật không hợp lệ." }, { status: 400 });
    }

    if (memberId === admin.id) {
      return NextResponse.json({ success: false, message: "Không thể tự thay đổi quyền hoặc trạng thái tài khoản đang sử dụng." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id: memberId },
      select: { id: true, role: true, status: true },
    });
    if (!target) {
      return NextResponse.json({ success: false, message: "Không tìm thấy thành viên." }, { status: 404 });
    }

    if (target.role === "SUPER_ADMIN" && admin.role !== "SUPER_ADMIN") {
      return NextResponse.json({ success: false, message: "Chỉ SUPER_ADMIN mới được thay đổi tài khoản SUPER_ADMIN." }, { status: 403 });
    }

    let updateData: { status?: "ACTIVE" | "INACTIVE" | "BANNED"; role?: "SUPER_ADMIN" | "ADMIN" | "MANAGER" | "STAFF" | "USER" };
    if (action === "status") {
      if (!["SUPER_ADMIN", "ADMIN"].includes(admin.role) || !statuses.includes(body.value)) {
        return NextResponse.json({ success: false, message: "Trạng thái không hợp lệ hoặc không đủ quyền." }, { status: 403 });
      }
      updateData = { status: body.value };
    } else {
      if (admin.role !== "SUPER_ADMIN") {
        return NextResponse.json({ success: false, message: "Chỉ SUPER_ADMIN được thay đổi vai trò." }, { status: 403 });
      }
      if (!roles.includes(body.value)) {
        return NextResponse.json({ success: false, message: "Vai trò không hợp lệ." }, { status: 400 });
      }
      updateData = { role: body.value };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.user.update({
        where: { id: memberId },
        data: updateData,
        select: { id: true, userCode: true, fullName: true, email: true, role: true, status: true },
      });

      await tx.adminAuditLog.create({
        data: {
          actorId: admin.id,
          action: action === "status" ? "UPDATE_MEMBER_STATUS" : "UPDATE_MEMBER_ROLE",
          entity: "User",
          entityId: memberId,
          oldData: { role: target.role, status: target.status },
          newData: { role: result.role, status: result.status },
        },
      });

      return result;
    });

    return NextResponse.json({ success: true, message: "Đã cập nhật thành viên.", member: updated });
  } catch (error) {
    console.error("ADMIN_MEMBERS_PATCH_ERROR:", error);
    return NextResponse.json({ success: false, message: "Không thể cập nhật thành viên." }, { status: 500 });
  }
}
