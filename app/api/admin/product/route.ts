import { NextResponse } from "next/server";
import { requireRole } from "../../services/auth/guards";
import { adminProductCreateSchema } from "@/app/lib/validations/catalog";
import { ProductStatus, UserRole } from "@/app/generated/prisma/enums";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/app/lib/prisma";
import { Permission, requirePermission } from "@/app/lib/permissions";

export async function GET(request: Request) {
  try {
    await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("q") || "";
    const status = searchParams.get("status") as ProductStatus | null;
    const collectionId = searchParams.get("collectionId");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(searchParams.get("limit") || "20", 10))
    );
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { fabric: { contains: search, mode: "insensitive" } },
      ];
    }

    if (status && Object.values(ProductStatus).includes(status)) {
      where.status = status;
    }

    if (collectionId) {
      where.collections = {
        some: { collectionId },
      };
    }

    const [products, total, groupedCounts] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          media: { orderBy: { sortOrder: "asc" } },
          variants: true,
          collections: { include: { collection: true } },
          _count: { select: { cartItems: true, orderItems: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
      prisma.product.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

    const countMap = new Map<ProductStatus, number>();
    for (const row of groupedCounts) {
      countMap.set(row.status, row._count._all);
    }

    return NextResponse.json({
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      counts: {
        active: countMap.get(ProductStatus.ACTIVE) || 0,
        draft: countMap.get(ProductStatus.DRAFT) || 0,
        archived: countMap.get(ProductStatus.ARCHIVED) || 0,
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }
    console.error("Admin list products error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const adminUser = await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_PRODUCTS);

    const body = await request.json();
    const result = adminProductCreateSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation failed", details: result.error.format() },
        { status: 400 }
      );
    }

    const data = result.data;

    const existingSlug = await prisma.product.findUnique({
      where: { slug: data.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "A product with this slug already exists." },
        { status: 409 }
      );
    }

    if (data.sku) {
      const existingSku = await prisma.product.findUnique({
        where: { sku: data.sku },
      });
      if (existingSku) {
        return NextResponse.json(
          { error: "A product with this SKU already exists." },
          { status: 409 }
        );
      }
    }

    const newProduct = await prisma.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        sku: data.sku,
        description: data.description,
        shortDescription: data.shortDescription,
        type: data.type,
        status: data.status,
        basePrice: data.basePrice ?? null,
        currency: data.currency,
        priceOnRequest: data.priceOnRequest,
        fabric: data.fabric,
        careInstructions: data.careInstructions,
        leadTimeDays: data.leadTimeDays,
        featured: data.featured,
        publishedById: adminUser.id,
        collections: {
          create: data.collectionIds.map((collectionId, index) => ({
            collectionId,
            sortOrder: index,
          })),
        },
        variants: {
          create: data.variants.map((v) => ({
            name: v.name,
            sku: v.sku,
            attributes: v.attributes as Prisma.InputJsonValue,
            priceAdjustment: v.priceAdjustment,
            stockQuantity: v.stockQuantity,
            isAvailable: v.isAvailable,
          })),
        },
        customizationOptions: {
          create: data.customizationOptions.map((opt) => ({
            name: opt.name,
            key: opt.key,
            type: opt.type,
            required: opt.required,
            choices: (opt.choices as Prisma.InputJsonValue) ?? undefined,
            priceAdjustment: opt.priceAdjustment,
            sortOrder: opt.sortOrder,
          })),
        },
        media: {
          create: data.media.map((m) => ({
            url: m.url,
            alt: m.alt,
            type: m.type,
            sortOrder: m.sortOrder,
            isPrimary: m.isPrimary,
          })),
        },
      },
      include: {
        media: true,
        variants: true,
        customizationOptions: true,
        collections: {
          include: { collection: true },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: "CREATE_PRODUCT",
        entityType: "Product",
        entityId: newProduct.id,
        changes: {
          name: newProduct.name,
          slug: newProduct.slug,
          status: newProduct.status,
        },
      },
    });

    return NextResponse.json(
      {
        message: "Product created successfully",
        product: newProduct,
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }
    console.error("Admin create product error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
