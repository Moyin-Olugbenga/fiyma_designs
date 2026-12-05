import { NextResponse } from "next/server";
import { requireRole } from "@/app/api/services/auth/guards";
import { OrderStatus, PaymentStatus, UserRole } from "@/app/generated/prisma/enums";
import { Prisma } from "@/app/generated/prisma/client";
import { Permission, requirePermission } from "@/app/lib/permissions";
import { prisma } from "@/app/lib/prisma";

export async function GET(request: Request) {
  try {
    const adminUser = await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.VIEW_ORDERS);

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("q") || "";
    const status = searchParams.get("status") as OrderStatus | null;
    const paymentStatus = searchParams.get("paymentStatus") as PaymentStatus | null;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "20", 10))
    );
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { customerName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    if (status && Object.values(OrderStatus).includes(status)) {
      where.status = status;
    }

    if (paymentStatus && Object.values(PaymentStatus).includes(paymentStatus)) {
      where.paymentStatus = paymentStatus;
    }

    const [orders, total, groupedCounts] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: true,
          payments: { orderBy: { createdAt: "desc" } },
          statusEvents: { orderBy: { createdAt: "desc" }, take: 1 },
          customer: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.order.count({ where }),
      prisma.order.groupBy({
        by: ["status"],
        where,
        _count: { _all: true },
      }),
    ]);

    const statusMap = new Map<OrderStatus, number>();
    for (const row of groupedCounts) {
      statusMap.set(row.status, row._count._all);
    }

    return NextResponse.json({
      orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      counts: {
        total,
        pendingPayment: statusMap.get(OrderStatus.PENDING_PAYMENT) || 0,
        confirmed: statusMap.get(OrderStatus.CONFIRMED) || 0,
        inProduction: statusMap.get(OrderStatus.IN_PRODUCTION) || 0,
        readyToShip: statusMap.get(OrderStatus.READY_TO_SHIP) || 0,
        completed: statusMap.get(OrderStatus.COMPLETED) || 0,
        cancelled: statusMap.get(OrderStatus.CANCELLED) || 0,
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }
    console.error("Admin list orders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
