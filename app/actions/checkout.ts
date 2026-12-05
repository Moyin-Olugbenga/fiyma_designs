"use server";

import crypto from "crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/api/services/auth/guards";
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

const checkoutActionSchema = z.object({
  email: z.string().email("A valid email address is required").optional().nullable(),
  phone: z.string().min(5, "Phone number is required").optional().nullable(),
  customerName: z.string().min(2, "Customer name is required").optional().nullable(),
  fulfillmentMethod: z
    .nativeEnum(FulfillmentMethod)
    .default(FulfillmentMethod.DELIVERY),
  shippingAddressSnapshot: z
    .object({
      recipientName: z.string().min(1, "Recipient name is required"),
      phone: z.string().min(5, "Contact phone is required"),
      line1: z.string().min(3, "Delivery address is required"),
      line2: z.string().optional().nullable(),
      city: z.string().min(1, "City is required"),
      state: z.string().min(1, "State is required"),
      country: z.string().default("NG"),
      postalCode: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
  customerNotes: z.string().max(1000).optional().nullable(),
});

export type CheckoutActionInput = z.input<typeof checkoutActionSchema>;

export interface CheckoutResult {
  orderNumber: string;
  redirectUrl: string;
  reference: string;
  subtotal: number;
  shippingTotal: number;
  grandTotal: number;
}

const checkoutCartInclude = {
  items: {
    include: {
      product: {
        include: { media: { orderBy: { sortOrder: "asc" as const } } },
      },
      variant: true,
    },
  },
} as const;

export async function initializeCheckoutAction(
  rawInput?: CheckoutActionInput
): Promise<{ success: boolean; data?: CheckoutResult; error?: string }> {
  try {
    const user = await getCurrentUser();
    const cookieStore = await cookies();

    // 1. Locate active cart for user or guest
    let cart = null;
    const guestToken = cookieStore.get(GUEST_CART_COOKIE)?.value;

    if (user) {
      cart = await prisma.cart.findFirst({
        where: { userId: user.id, status: CartStatus.ACTIVE },
        include: checkoutCartInclude,
      });
    } else if (guestToken) {
      const guestTokenHash = crypto
        .createHash("sha256")
        .update(guestToken)
        .digest("hex");

      cart = await prisma.cart.findFirst({
        where: { guestTokenHash, status: CartStatus.ACTIVE },
        include: checkoutCartInclude,
      });
    }

    if (!cart || cart.items.length === 0) {
      return {
        success: false,
        error:
          "Your shopping bag is empty. Please add pieces before proceeding to checkout.",
      };
    }

    // 2. Validate input and resolve customer details
    const parseResult = checkoutActionSchema.safeParse(rawInput || {});
    if (!parseResult.success) {
      return {
        success: false,
        error:
          parseResult.error.issues[0]?.message ||
          "Please verify your contact and delivery details.",
      };
    }

    const input = parseResult.data;
    const email = (input.email || user?.email || "").trim().toLowerCase();
    const customerName = (
      input.customerName ||
      (user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "")
    ).trim();
    const phone = (input.phone || user?.phone || "").trim();

    if (!email || !email.includes("@")) {
      return {
        success: false,
        error:
          "Please provide a valid email address to receive your order confirmation.",
      };
    }

    if (!customerName || customerName.length < 2) {
      return {
        success: false,
        error: "Please enter your full name for your order.",
      };
    }

    if (!phone || phone.length < 5) {
      return {
        success: false,
        error: "Please provide a valid phone number so our concierge can reach you.",
      };
    }

    const fulfillmentMethod =
      input.fulfillmentMethod || FulfillmentMethod.DELIVERY;

    if (
      fulfillmentMethod === FulfillmentMethod.DELIVERY &&
      !input.shippingAddressSnapshot?.line1
    ) {
      return {
        success: false,
        error: "Please provide a delivery street address or select Atelier Pickup.",
      };
    }

    // 3. Server-side item validation, price calculation & stock verification
    let subtotal = 0;
    const customizationTotal = 0;
    const variantDecrements: Array<{ variantId: string; quantity: number }> = [];

    const orderItemsData = [];

    for (const item of cart.items) {
      if (item.product.status !== ProductStatus.ACTIVE) {
        return {
          success: false,
          error: `The piece "${item.product.name}" is no longer available. Please remove it from your bag.`,
        };
      }

      if (item.product.priceOnRequest || item.product.basePrice == null) {
        return {
          success: false,
          error: `"${item.product.name}" is priced on bespoke request. Please contact us via WhatsApp or the Bespoke Enquiry page.`,
        };
      }

      const baseUnitPrice = Number(item.product.basePrice);
      let variantAdj = 0;

      if (item.variantId) {
        if (!item.variant || !item.variant.isAvailable) {
          return {
            success: false,
            error: `Selected size/variant for "${item.product.name}" is no longer available.`,
          };
        }

        if (
          item.variant.stockQuantity != null &&
          item.variant.stockQuantity < item.quantity
        ) {
          return {
            success: false,
            error: `Insufficient stock for "${item.product.name}" (${item.variant.name}). Only ${item.variant.stockQuantity} remaining.`,
          };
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
          ? {
              name: item.variant.name,
              attributes: item.variant.attributes,
            }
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
      fulfillmentMethod === FulfillmentMethod.DELIVERY
        ? getDeliveryFeeNgn()
        : 0;
    const grandTotal = subtotal + customizationTotal + shippingTotal;

    const randomSuffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    const orderNumber = `FYM-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`;
    const paymentReference = `BANK-${orderNumber}`;

    // 4. Atomic Transaction: Verify stock, create Order + Manual Payment, convert Cart
    const order = await prisma.$transaction(async (tx) => {
      for (const dec of variantDecrements) {
        const updated = await tx.productVariant.updateMany({
          where: {
            id: dec.variantId,
            isAvailable: true,
            stockQuantity: { gte: dec.quantity },
          },
          data: {
            stockQuantity: { decrement: dec.quantity },
          },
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
          email,
          phone,
          customerName,
          status: OrderStatus.PENDING_PAYMENT,
          paymentStatus: PaymentStatus.PENDING,
          currency: "NGN",
          subtotal,
          customizationTotal,
          discountTotal: 0,
          shippingTotal,
          grandTotal,
          fulfillmentMethod,
          shippingAddress: input.shippingAddressSnapshot ?? undefined,
          customerNotes: input.customerNotes || null,
          items: {
            create: orderItemsData,
          },
          statusEvents: {
            create: {
              toStatus: OrderStatus.PENDING_PAYMENT,
              note: "Order placed for manual bank transfer; awaiting transfer confirmation on WhatsApp.",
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
        // Ignore cookie deletion errors if headers already closed
      }
    }

    const redirectUrl = `/checkout/confirmation?order=${encodeURIComponent(
      order.orderNumber
    )}&method=bank_transfer`;

    return {
      success: true,
      data: {
        orderNumber: order.orderNumber,
        redirectUrl,
        reference: paymentReference,
        subtotal,
        shippingTotal,
        grandTotal,
      },
    };
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_CONFLICT") {
      return {
        success: false,
        error:
          "One or more selected pieces just sold out. Please review your bag and try again.",
      };
    }

    console.error("initializeCheckoutAction error:", error);
    return {
      success: false,
      error: "Unable to place your order right now. Please try again shortly.",
    };
  }
}
