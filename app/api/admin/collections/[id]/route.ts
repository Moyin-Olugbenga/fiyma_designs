import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/services/auth/guards';
import { ContentStatus, UserRole } from '@/app/generated/prisma/enums';
import { Permission, requirePermission } from '@/app/lib/permissions';
import { prisma } from '@/app/lib/prisma';
import { z } from 'zod';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const updateCollectionSchema = z.object({
  name: z.string().min(1).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  headline: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  heroImageUrl: z.string().url().optional().nullable(),
  mobileHeroImageUrl: z.string().url().optional().nullable(),
  sortOrder: z.number().int().optional(),
  isFeatured: z.boolean().optional(),
  status: z.nativeEnum(ContentStatus).optional(),
});

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const adminUser = await requireRole([
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_CONTENT);

    const { id } = await context.params;
    const body = await request.json();
    const result = updateCollectionSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Validation failed', details: result.error.format() }, { status: 400 });
    }

    const data = result.data;

    const existing = await prisma.collection.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    if (data.slug && data.slug !== existing.slug) {
      const slugConflict = await prisma.collection.findUnique({ where: { slug: data.slug } });
      if (slugConflict) {
        return NextResponse.json({ error: 'Slug is already used by another collection' }, { status: 409 });
      }
    }

    const updated = await prisma.collection.update({
      where: { id },
      data,
      include: {
        _count: { select: { products: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: 'UPDATE_COLLECTION',
        entityType: 'Collection',
        entityId: id,
        changes: data,
      },
    });

    return NextResponse.json({ message: 'Collection updated successfully', collection: updated });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    console.error('Admin update collection error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const adminUser = await requireRole([
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_CONTENT);

    const { id } = await context.params;

    // Remove relations first
    await prisma.productCollection.deleteMany({ where: { collectionId: id } });
    await prisma.collection.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: 'DELETE_COLLECTION',
        entityType: 'Collection',
        entityId: id,
      },
    });

    return NextResponse.json({ message: 'Collection deleted successfully' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    console.error('Admin delete collection error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
