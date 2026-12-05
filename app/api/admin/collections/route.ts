import { NextResponse } from 'next/server';
import { requireRole } from '@/app/api/services/auth/guards';
import { UserRole } from '@/app/generated/prisma/enums';
import { Permission, requirePermission } from '@/app/lib/permissions';
import { prisma } from '@/app/lib/prisma';
import { adminCollectionSchema } from '@/app/lib/validations/catalog';

export async function GET() {
  try {
    const adminUser = await requireRole([
      UserRole.STAFF,
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_CONTENT);

    const collections = await prisma.collection.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    return NextResponse.json({ collections });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    console.error('Admin list collections error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const adminUser = await requireRole([
      UserRole.ADMIN,
      UserRole.SUPER_ADMIN,
    ]);

    requirePermission(adminUser, Permission.MANAGE_CONTENT);

    const body = await request.json();
    const result = adminCollectionSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.format() },
        { status: 400 }
      );
    }

    const data = result.data;

    // Check slug uniqueness
    const existingSlug = await prisma.collection.findUnique({
      where: { slug: data.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: 'A lookbook collection with this slug already exists.' },
        { status: 409 }
      );
    }

    const collection = await prisma.collection.create({
      data: {
        name: data.name,
        slug: data.slug,
        headline: data.headline,
        description: data.description,
        heroImageUrl: data.heroImageUrl,
        mobileHeroImageUrl: data.mobileHeroImageUrl,
        sortOrder: data.sortOrder,
        isFeatured: data.isFeatured,
        status: data.status,
      },
      include: {
        _count: { select: { products: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        action: 'CREATE_COLLECTION',
        entityType: 'Collection',
        entityId: collection.id,
        changes: data,
      },
    });

    return NextResponse.json(
      { message: 'Lookbook collection created successfully', collection },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
    console.error('Admin create collection error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
