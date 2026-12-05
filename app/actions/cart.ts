"use server";

import crypto from "crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/api/services/auth/guards";
import { CartStatus, ProductStatus } from "@/app/generated/prisma/enums";
import type { Prisma } from "@/app/generated/prisma/client";

const GUEST_CART_COOKIE = "fiymah_guest_cart";

export interface CartProductDTO {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  currency: string;
  primaryImageUrl?: string | null;
  type?: string;
}

export interface CartVariantDTO {
  id: string;
  name: string;
  sku?: string | null;
  priceAdjustment: number;
  attributes?: Record<string, unknown> | null;
  isAvailable: boolean;
  stockQuantity?: number | null;
}

export interface CartItemDTO {
  id: string;
  cartId: string;
  productId: string;
  variantId?: string | null;
  measurementProfileId?: string | null;
  quantity: number;
  selectedOptions?: Record<string, unknown> | null;
  customMeasurements?: Record<string, unknown> | null;
  notes?: string | null;
  unitPrice: number;
  totalPrice: number;
  product: CartProductDTO;
  variant?: CartVariantDTO | null;
}

export interface CartDTO {
  id: string;
  userId?: string | null;
  status: string;
  items: CartItemDTO[];
  itemCount: number;
  subtotal: number;
  currency: string;
}

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

const jsonRecordSchema = z.record(z.string(), z.unknown()).nullable().optional();

const addToCartSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required"),
  variantId: z.string().trim().min(1).nullable().optional(),
  measurementProfileId: z.string().trim().min(1).nullable().optional(),
  quantity: z.number().int().min(1).max(50).default(1),
  selectedOptions: jsonRecordSchema,
  customMeasurements: jsonRecordSchema,
  notes: z.string().trim().max(500).nullable().optional(),
});

const updateQuantitySchema = z.object({
  itemId: z.string().trim().min(1, "Item ID is required"),
  quantity: z.number().int().min(0).max(50),
});

const itemIdSchema = z.string().trim().min(1, "Item ID is required");

export type AddToCartInput = z.infer<typeof addToCartSchema>;

const cartInclude = {
  items: {
    include: {
      variant: true,
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          basePrice: true,
          currency: true,
          type: true,
          media: {
            select: {
              url: true,
              isPrimary: true,
            },
            orderBy: [
              { isPrimary: "desc" },
              { sortOrder: "asc" },
            ],
            take: 1,
          },
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

type CartWithRelations = Prisma.CartGetPayload<{
  include: typeof cartInclude;
}>;

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function normalizeJson(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  if (Array.isArray(value)) {
    return JSON.stringify(value.map((entry) => JSON.parse(normalizeJson(entry) || "null")));
  }
  const sortedKeys = Object.keys(value as Record<string, unknown>).sort();
  const normalized: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    normalized[key] = (value as Record<string, unknown>)[key];
  }
  return JSON.stringify(normalized);
}

function isSameCartLine(
  a: {
    productId: string;
    variantId: string | null;
    measurementProfileId: string | null;
    selectedOptions: Prisma.JsonValue | null;
    customMeasurements: Prisma.JsonValue | null;
  },
  b: {
    productId: string;
    variantId: string | null;
    measurementProfileId: string | null;
    selectedOptions: unknown;
    customMeasurements: unknown;
  }
): boolean {
  return (
    a.productId === b.productId &&
    (a.variantId ?? null) === (b.variantId ?? null) &&
    (a.measurementProfileId ?? null) === (b.measurementProfileId ?? null) &&
    normalizeJson(a.selectedOptions) === normalizeJson(b.selectedOptions) &&
    normalizeJson(a.customMeasurements) === normalizeJson(b.customMeasurements)
  );
}

function serializeCart(cart: CartWithRelations | null): CartDTO {
  if (!cart) {
    return {
      id: "",
      userId: null,
      status: CartStatus.ACTIVE,
      items: [],
      itemCount: 0,
      subtotal: 0,
      currency: "NGN",
    };
  }

  const items: CartItemDTO[] = cart.items.map((item) => {
    const basePrice = Number(item.product?.basePrice ?? 0);
    const variantAdj = Number(item.variant?.priceAdjustment ?? 0);
    const unitPrice = Math.max(0, basePrice + variantAdj);
    const totalPrice = unitPrice * item.quantity;

    return {
      id: item.id,
      cartId: item.cartId,
      productId: item.productId,
      variantId: item.variantId ?? null,
      measurementProfileId: item.measurementProfileId ?? null,
      quantity: item.quantity,
      selectedOptions:
        (item.selectedOptions as Record<string, unknown> | null) ?? null,
      customMeasurements:
        (item.customMeasurements as Record<string, unknown> | null) ?? null,
      notes: item.notes ?? null,
      unitPrice,
      totalPrice,
      product: {
        id: item.product?.id ?? item.productId,
        name: item.product?.name ?? "Product",
        slug: item.product?.slug ?? "",
        basePrice,
        currency: item.product?.currency ?? "NGN",
        primaryImageUrl: item.product?.media?.[0]?.url ?? null,
        type: item.product?.type,
      },
      variant: item.variant
        ? {
            id: item.variant.id,
            name: item.variant.name,
            sku: item.variant.sku ?? null,
            priceAdjustment: variantAdj,
            attributes:
              (item.variant.attributes as Record<string, unknown> | null) ?? null,
            isAvailable: item.variant.isAvailable,
            stockQuantity: item.variant.stockQuantity,
          }
        : null,
    };
  });

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const currency = items[0]?.product.currency ?? "NGN";

  return {
    id: cart.id,
    userId: cart.userId ?? null,
    status: cart.status,
    items,
    itemCount,
    subtotal,
    currency,
  };
}

async function mergeGuestCartIntoUserCart(
  userId: string,
  guestToken: string,
  cookieStore: Awaited<ReturnType<typeof cookies>>
): Promise<CartWithRelations | null> {
  const guestTokenHash = hashToken(guestToken);

  const mergedCart = await prisma.$transaction(async (tx) => {
    const guestCart = await tx.cart.findFirst({
      where: { guestTokenHash, status: CartStatus.ACTIVE },
      include: cartInclude,
    });

    let userCart = await tx.cart.findFirst({
      where: { userId, status: CartStatus.ACTIVE },
      include: cartInclude,
    });

    if (!guestCart || guestCart.items.length === 0) {
      if (guestCart) {
        await tx.cart.delete({ where: { id: guestCart.id } });
      }
      return userCart;
    }

    if (!userCart) {
      userCart = await tx.cart.create({
        data: { userId, status: CartStatus.ACTIVE },
        include: cartInclude,
      });
    }

    if (guestCart.id !== userCart.id) {
      for (const gItem of guestCart.items) {
        const match = userCart.items.find((uItem) =>
          isSameCartLine(uItem, gItem)
        );

        if (match) {
          const maxStock = match.variant?.stockQuantity;
          const nextQty =
            maxStock != null
              ? Math.min(match.quantity + gItem.quantity, maxStock)
              : match.quantity + gItem.quantity;

          await tx.cartItem.update({
            where: { id: match.id },
            data: { quantity: nextQty },
          });
        } else {
          await tx.cartItem.create({
            data: {
              cartId: userCart.id,
              productId: gItem.productId,
              variantId: gItem.variantId,
              measurementProfileId: gItem.measurementProfileId,
              quantity: gItem.quantity,
              selectedOptions:
                (gItem.selectedOptions as Prisma.InputJsonValue) ?? undefined,
              customMeasurements:
                (gItem.customMeasurements as Prisma.InputJsonValue) ?? undefined,
              notes: gItem.notes,
            },
          });
        }
      }

      await tx.cartItem.deleteMany({ where: { cartId: guestCart.id } });
      await tx.cart.delete({ where: { id: guestCart.id } });
    }

    return tx.cart.findUnique({
      where: { id: userCart.id },
      include: cartInclude,
    });
  });

  try {
    cookieStore.delete(GUEST_CART_COOKIE);
  } catch {
    // Ignore cookie deletion in read-only contexts
  }

  return mergedCart;
}

async function findActiveCart(): Promise<CartWithRelations | null> {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_CART_COOKIE)?.value;

  if (user) {
    if (guestToken) {
      return mergeGuestCartIntoUserCart(user.id, guestToken, cookieStore);
    }

    return prisma.cart.findFirst({
      where: { userId: user.id, status: CartStatus.ACTIVE },
      include: cartInclude,
    });
  }

  if (!guestToken) return null;

  return prisma.cart.findFirst({
    where: { guestTokenHash: hashToken(guestToken), status: CartStatus.ACTIVE },
    include: cartInclude,
  });
}

async function getOrCreateActiveCart(): Promise<CartWithRelations | null> {
  const existing = await findActiveCart();
  if (existing) return existing;

  const user = await getCurrentUser();
  const cookieStore = await cookies();

  if (user) {
    return prisma.cart.create({
      data: { userId: user.id, status: CartStatus.ACTIVE },
      include: cartInclude,
    });
  }

  const newToken = crypto.randomBytes(32).toString("hex");
  const cart = await prisma.cart.create({
    data: { guestTokenHash: hashToken(newToken), status: CartStatus.ACTIVE },
    include: cartInclude,
  });

  cookieStore.set({
    name: GUEST_CART_COOKIE,
    value: newToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60,
    path: "/",
  });

  return cart;
}

export async function getCartAction(): Promise<ActionResult<CartDTO>> {
  try {
    const cart = await findActiveCart();
    return { success: true, data: serializeCart(cart) };
  } catch (error) {
    console.error("getCartAction error:", error);
    return { success: false, error: "Failed to retrieve shopping bag." };
  }
}

export async function addToCartAction(
  rawInput: AddToCartInput
): Promise<ActionResult<CartDTO>> {
  try {
    const parsed = addToCartSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid cart input",
      };
    }

    const {
      productId,
      variantId,
      measurementProfileId,
      quantity,
      selectedOptions,
      customMeasurements,
      notes,
    } = parsed.data;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, status: true, priceOnRequest: true, basePrice: true },
    });

    if (!product || product.status !== ProductStatus.ACTIVE) {
      return {
        success: false,
        error: "This piece is currently unavailable or out of stock.",
      };
    }

    if (product.priceOnRequest || product.basePrice == null) {
      return {
        success: false,
        error:
          "This piece is priced on bespoke request. Please submit an enquiry instead.",
      };
    }

    let stockLimit: number | null = null;
    if (variantId) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: variantId },
        select: {
          id: true,
          productId: true,
          isAvailable: true,
          stockQuantity: true,
        },
      });

      if (!variant || !variant.isAvailable || variant.productId !== productId) {
        return {
          success: false,
          error: "Selected size or variant is currently unavailable.",
        };
      }

      stockLimit = variant.stockQuantity ?? null;
      if (stockLimit != null && stockLimit < quantity) {
        return {
          success: false,
          error: `Only ${stockLimit} item(s) available in this size/variant.`,
        };
      }
    }

    const cart = await getOrCreateActiveCart();
    if (!cart) {
      return { success: false, error: "Unable to initialize shopping bag" };
    }

    const existingItem = cart.items.find((item) =>
      isSameCartLine(item, {
        productId,
        variantId: variantId ?? null,
        measurementProfileId: measurementProfileId ?? null,
        selectedOptions,
        customMeasurements,
      })
    );

    if (existingItem) {
      const nextQuantity = existingItem.quantity + quantity;
      if (stockLimit != null && nextQuantity > stockLimit) {
        return {
          success: false,
          error: `Only ${stockLimit} item(s) available in this size/variant.`,
        };
      }

      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: { increment: quantity },
          notes: notes ?? existingItem.notes,
        },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          variantId: variantId ?? null,
          measurementProfileId: measurementProfileId ?? null,
          quantity,
          selectedOptions:
            (selectedOptions as Prisma.InputJsonValue) ?? undefined,
          customMeasurements:
            (customMeasurements as Prisma.InputJsonValue) ?? undefined,
          notes: notes ?? null,
        },
      });
    }

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: cartInclude,
    });

    return { success: true, data: serializeCart(updatedCart) };
  } catch (error) {
    console.error("addToCartAction error:", error);
    return { success: false, error: "Failed to add item to shopping bag." };
  }
}

export async function updateCartItemQuantityAction(
  itemId: string,
  quantity: number
): Promise<ActionResult<CartDTO>> {
  try {
    const parsed = updateQuantitySchema.safeParse({ itemId, quantity });
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid quantity update",
      };
    }

    const cart = await findActiveCart();
    if (!cart) {
      return { success: false, error: "Cart not found" };
    }

    const item = await prisma.cartItem.findUnique({
      where: { id: parsed.data.itemId },
      select: {
        id: true,
        cartId: true,
        variant: { select: { stockQuantity: true } },
      },
    });

    if (!item || item.cartId !== cart.id) {
      return { success: false, error: "Cart item not found or unauthorized" };
    }

    if (parsed.data.quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const stockLimit = item.variant?.stockQuantity ?? null;
      if (stockLimit != null && parsed.data.quantity > stockLimit) {
        return {
          success: false,
          error: `Maximum available quantity for this piece is ${stockLimit}.`,
        };
      }

      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: parsed.data.quantity },
      });
    }

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: cartInclude,
    });

    return { success: true, data: serializeCart(updatedCart) };
  } catch (error) {
    console.error("updateCartItemQuantityAction error:", error);
    return { success: false, error: "Failed to update item quantity." };
  }
}

export async function removeCartItemAction(
  itemId: string
): Promise<ActionResult<CartDTO>> {
  try {
    const parsed = itemIdSchema.safeParse(itemId);
    if (!parsed.success) {
      return { success: false, error: "Item ID is required" };
    }

    const cart = await findActiveCart();
    if (!cart) {
      return { success: false, error: "Cart not found" };
    }

    const item = await prisma.cartItem.findUnique({
      where: { id: parsed.data },
      select: { id: true, cartId: true },
    });

    if (!item || item.cartId !== cart.id) {
      return { success: false, error: "Cart item not found or unauthorized" };
    }

    await prisma.cartItem.delete({ where: { id: item.id } });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: cartInclude,
    });

    return { success: true, data: serializeCart(updatedCart) };
  } catch (error) {
    console.error("removeCartItemAction error:", error);
    return { success: false, error: "Failed to remove item from bag." };
  }
}

export async function clearCartAction(): Promise<ActionResult<CartDTO>> {
  try {
    const cart = await findActiveCart();
    if (!cart) {
      return { success: true, data: serializeCart(null) };
    }

    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });

    const updatedCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: cartInclude,
    });

    return { success: true, data: serializeCart(updatedCart) };
  } catch (error) {
    console.error("clearCartAction error:", error);
    return { success: false, error: "Failed to clear shopping bag." };
  }
}