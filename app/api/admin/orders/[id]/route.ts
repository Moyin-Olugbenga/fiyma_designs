import { requireRole } from "@/app/api/services/auth/guards";
import { OrderStatus, PaymentStatus, UserRole } from "@/app/generated/prisma/enums";
import { Permission, requirePermission } from "@/app/lib/permissions";
import { prisma } from "@/app/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  adminNotes: z.string().optional().nullable(),
  note: z.string().optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const adminUser = await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.VIEW_ORDERS);

    const { id } = await context.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            variant: true,
            measurementProfile: true,
          },
        },
        payments: true,
        statusEvents: {
          orderBy: { createdAt: "desc" },
        },
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            measurementProfiles: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }
    console.error("Admin fetch order error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const adminUser = await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_ORDERS);

    const { id } = await context.params;
    const body = await request.json();
    const result = updateOrderStatusSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.format() },
        { status: 400 }
      );
    }

    const { status, paymentStatus, adminNotes, note } = result.data;

    const order = await prisma.order.findUnique({
      where: { id },
      include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const now = new Date();
    const effectivePaymentStatus = paymentStatus ?? order.paymentStatus;
    const markingPaid =
      paymentStatus === PaymentStatus.SUCCESS &&
      order.paymentStatus !== PaymentStatus.SUCCESS;

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: {
          status,
          paymentStatus: effectivePaymentStatus,
          paidAt: markingPaid ? now : order.paidAt,
          adminNotes: adminNotes !== undefined ? adminNotes : order.adminNotes,
          statusEvents: {
            create: {
              fromStatus: order.status,
              toStatus: status,
              note:
                note ||
                (markingPaid
                  ? `Manual bank transfer verified & order moved to ${status}.`
                  : `Status updated to ${status} by admin.`),
              actorId: adminUser.id,
            },
          },
        },
        include: { statusEvents: true, items: true, payments: true },
      });

      if (paymentStatus && order.payments[0]) {
        await tx.payment.update({
          where: { id: order.payments[0].id },
          data: {
            status: paymentStatus,
            verifiedAt: markingPaid ? now : order.payments[0].verifiedAt,
            paidAt: markingPaid ? now : order.payments[0].paidAt,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: adminUser.id,
          action: "UPDATE_ORDER_STATUS",
          entityType: "Order",
          entityId: id,
          changes: {
            fromStatus: order.status,
            toStatus: status,
            fromPaymentStatus: order.paymentStatus,
            toPaymentStatus: effectivePaymentStatus,
            note,
            adminNotes,
          },
        },
      });

      return updated;
    });

    return NextResponse.json({
      message: "Order updated successfully",
      order: updatedOrder,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }
    console.error("Admin update order error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
