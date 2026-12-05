import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/services/auth/guards';
import { ProductStatus, UserRole } from '@/app/generated/prisma/enums';
import { Permission, requirePermission } from '@/app/lib/permissions';
import { prisma } from '@/app/lib/prisma';
import { z } from 'zod';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().optional(),
  shortDescription: z.string().optional().nullable(),
  status: z.nativeEnum(ProductStatus).optional(),
  basePrice: z.number().positive().optional().nullable(),
  fabric: z.string().optional().nullable(),
  careInstructions: z.string().optional().nullable(),
  leadTimeDays: z.number().int().optional().nullable(),
  featured: z.boolean().optional(),
  collectionIds: z.array(z.string()).optional(),
});

export async function GET(request: Request, context: RouteContext) {
  try {
    const adminUser = await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    const { id } = await context.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        media: { orderBy: { sortOrder: 'asc' } },
        variants: true,
        customizationOptions: true,
        collections: { include: { collection: true } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const adminUser = await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_PRODUCTS);

    const { id } = await context.params;
    const body = await request.json();
    const result = updateProductSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 });
    }

    const data = result.data;

    const existingProduct = await prisma.product.findUnique({ where: { id } });
    if (!existingProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Check slug uniqueness if updating slug
    if (data.slug && data.slug !== existingProduct.slug) {
      const slugConflict = await prisma.product.findUnique({ where: { slug: data.slug } });
      if (slugConflict) {
        return NextResponse.json({ error: 'Slug is already in use by another piece.' }, { status: 409 });
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.slug && { slug: data.slug }),
        ...(data.description && { description: data.description }),
        ...(data.shortDescription !== undefined && { shortDescription: data.shortDescription }),
        ...(data.status && { status: data.status }),
        ...(data.basePrice !== undefined && { basePrice: data.basePrice }),
        ...(data.fabric !== undefined && { fabric: data.fabric }),
        ...(data.careInstructions !== undefined && { careInstructions: data.careInstructions }),
        ...(data.leadTimeDays !== undefined && { leadTimeDays: data.leadTimeDays }),
        ...(data.featured !== undefined && { featured: data.featured }),
        ...(data.collectionIds && {
          collections: {
            deleteMany: {},
            create: data.collectionIds.map((cId, idx) => ({
              collectionId: cId,
              sortOrder: idx,
            })),
          },
        }),
      },
      include: {
        media: true,
        variants: true,
        collections: { include: { collection: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: 'UPDATE_PRODUCT',
        entityType: 'Product',
        entityId: id,
        changes: data,
      },
    });

    return NextResponse.json({ message: 'Product updated successfully', product: updated });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    console.error('Admin update product error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const adminUser = await requireRole([
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_PRODUCTS);

    const { id } = await context.params;

    // Check if product has active orders
    const orderItemsCount = await prisma.orderItem.count({ where: { productId: id } });

    if (orderItemsCount > 0) {
      // Archive instead of hard delete to preserve financial and audit records
      const archived = await prisma.product.update({
        where: { id },
        data: { status: ProductStatus.ARCHIVED },
      });
      return NextResponse.json({
        message: 'Product has associated historical orders; safely archived instead of hard-deleted.',
        product: archived,
      });
    }

    await prisma.product.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: 'DELETE_PRODUCT',
        entityType: 'Product',
        entityId: id,
      },
    });

    return NextResponse.json({ message: 'Product deleted permanently' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    console.error('Admin delete product error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
