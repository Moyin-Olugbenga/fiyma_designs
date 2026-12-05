import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { getCurrentUser } from "../../services/auth/guards";
import { checkoutInitializeSchema } from "@/app/lib/validations/checkout";
import { prisma } from "@/app/lib/prisma";
import {
  CartStatus,
  FulfillmentMethod,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  ProductStatus,
} from "@/app/generated/prisma/enums";
import { getDeliveryFeeNgn } from "@/app/lib/config/business";

const GUEST_CART_COOKIE = "fiymah_guest_cart";

const cartInclude = {
  items: {
    include: {
      product: {
        include: { media: { orderBy: { sortOrder: "asc" as const } } },
      },
      variant: true,
    },
  },
} as const;

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const cookieStore = await cookies();
    const body = await request.json();

    const result = checkoutInitializeSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.format() },
        { status: 400 }
      );
    }

    const input = result.data;

    // 1. Locate active cart for user or guest
    let cart = null;
    const guestToken = cookieStore.get(GUEST_CART_COOKIE)?.value;

    if (user) {
      cart = await prisma.cart.findFirst({
        where: { userId: user.id, status: CartStatus.ACTIVE },
        include: cartInclude,
      });
    } else if (guestToken) {
      const guestTokenHash = crypto
        .createHash("sha256")
        .update(guestToken)
        .digest("hex");
      cart = await prisma.cart.findFirst({
        where: { guestTokenHash, status: CartStatus.ACTIVE },
        include: cartInclude,
      });
    }

    if (!cart || cart.items.length === 0) {
      return NextResponse.json(
        { error: "Cart is empty or not found" },
        { status: 400 }
      );
    }

    if (
      input.fulfillmentMethod === FulfillmentMethod.DELIVERY &&
      !input.shippingAddressSnapshot?.line1
    ) {
      return NextResponse.json(
        { error: "Delivery address is required for delivery orders" },
        { status: 400 }
      );
    }

    // 2. Server-side price calculation, stock & item validation
    let subtotal = 0;
    const customizationTotal = 0;
    const orderItemsData = [];
    const variantDecrements: Array<{ variantId: string; quantity: number }> = [];

    for (const item of cart.items) {
      if (item.product.status !== ProductStatus.ACTIVE) {
        return NextResponse.json(
          { error: `Product "${item.product.name}" is no longer active.` },
          { status: 400 }
        );
      }

      if (item.product.priceOnRequest || item.product.basePrice == null) {
        return NextResponse.json(
          { error: `Product "${item.product.name}" requires a custom quote.` },
          { status: 400 }
        );
      }

      const baseUnitPrice = Number(item.product.basePrice);
      let variantAdj = 0;

      if (item.variantId) {
        if (!item.variant || !item.variant.isAvailable) {
          return NextResponse.json(
            {
              error: `Selected variant for "${item.product.name}" is unavailable.`,
            },
            { status: 400 }
          );
        }

        if (
          item.variant.stockQuantity != null &&
          item.variant.stockQuantity < item.quantity
        ) {
          return NextResponse.json(
            {
              error: `Insufficient stock for "${item.product.name}" (${item.variant.name}).`,
            },
            { status: 400 }
          );
        }

        if (item.variant.stockQuantity != null) {
          variantDecrements.push({
            variantId: item.variant.id,
            quantity: item.quantity,
          });
        }

        variantAdj = Number(item.variant.priceAdjustment || 0);
      }

      const unitPrice = baseUnitPrice + variantAdj;
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;

      const primaryImage =
        item.product.media.find((m) => m.isPrimary)?.url ||
        item.product.media[0]?.url ||
        null;

      orderItemsData.push({
        productId: item.productId,
        variantId: item.variantId,
        measurementProfileId: item.measurementProfileId,
        productName: item.product.name,
        productSku: item.variant?.sku || item.product.sku,
        productImageUrl: primaryImage,
        variantSnapshot: item.variant
          ? { name: item.variant.name, attributes: item.variant.attributes }
          : undefined,
        customizationSnapshot: item.selectedOptions ?? undefined,
        measurementSnapshot: item.customMeasurements ?? undefined,
        descriptionSnapshot: item.product.shortDescription,
        quantity: item.quantity,
        unitPrice,
        customizationFee: 0,
        lineTotal,
      });
    }

    const shippingTotal =
      input.fulfillmentMethod === FulfillmentMethod.DELIVERY
        ? getDeliveryFeeNgn()
        : 0;
    const grandTotal = subtotal + customizationTotal + shippingTotal;
    const randomSuffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    const orderNumber = `FYM-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`;
    const paymentReference = `BANK-${orderNumber}`;

    // 3. Database Transaction: Create Order, Manual Payment record, and convert Cart
    const order = await prisma.$transaction(async (tx) => {
      for (const dec of variantDecrements) {
        const updated = await tx.productVariant.updateMany({
          where: {
            id: dec.variantId,
            isAvailable: true,
            stockQuantity: { gte: dec.quantity },
          },
          data: { stockQuantity: { decrement: dec.quantity } },
        });
        if (updated.count === 0) {
          throw new Error("STOCK_CONFLICT");
        }
      }

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          customerId: user ? user.id : null,
          cartId: cart.id,
          email: input.email,
          phone: input.phone,
          customerName: input.customerName,
          status: OrderStatus.PENDING_PAYMENT,
          paymentStatus: PaymentStatus.PENDING,
          currency: "NGN",
          subtotal,
          customizationTotal,
          discountTotal: 0,
          shippingTotal,
          grandTotal,
          fulfillmentMethod: input.fulfillmentMethod,
          shippingAddress: input.shippingAddressSnapshot ?? undefined,
          customerNotes: input.customerNotes,
          items: {
            create: orderItemsData,
          },
          statusEvents: {
            create: {
              toStatus: OrderStatus.PENDING_PAYMENT,
              note: "Order placed for manual bank transfer; awaiting transfer confirmation.",
              actorId: user ? user.id : null,
            },
          },
        },
      });

      await tx.payment.create({
        data: {
          orderId: newOrder.id,
          provider: PaymentProvider.MANUAL,
          providerReference: paymentReference,
          status: PaymentStatus.PENDING,
          amount: grandTotal,
          currency: "NGN",
        },
      });

      await tx.cart.update({
        where: { id: cart.id },
        data: { status: CartStatus.CONVERTED },
      });

      return newOrder;
    });

    if (!user && guestToken) {
      try {
        cookieStore.delete(GUEST_CART_COOKIE);
      } catch {
        // Ignore
      }
    }

    return NextResponse.json({
      message: "Order initialized for manual bank transfer",
      orderNumber: order.orderNumber,
      redirectUrl: `/checkout/confirmation?order=${encodeURIComponent(
        order.orderNumber
      )}&method=bank_transfer`,
      reference: paymentReference,
      grandTotal,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_CONFLICT") {
      return NextResponse.json(
        { error: "One or more selected items are out of stock." },
        { status: 409 }
      );
    }
    console.error("Checkout initialization error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
