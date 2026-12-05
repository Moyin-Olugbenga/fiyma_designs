import Footer from "@/components/ui/footer";
import Navbar from "@/components/ui/navbar";
import GalleryCatalog, {
  GalleryCollectionOption,
  GalleryProductItem,
} from "@/components/products/gallery-catalog";
import { prisma } from "@/app/lib/prisma";
import { ContentStatus, ProductStatus } from "@/app/generated/prisma/enums";
import { Prisma } from "@/app/generated/prisma/client";

interface GalleryPageProps {
  searchParams?: Promise<{
    collection?: string;
    q?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function GalleryPage({ searchParams }: GalleryPageProps) {
  const params = (await searchParams) || {};
  const activeCollection = (params.collection || "all").trim();
  const query = (params.q || "").trim();
  const sort = params.sort || "newest";
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1);
  const limit = 12;
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    status: ProductStatus.ACTIVE,
  };

  if (activeCollection && activeCollection !== "all") {
    where.collections = {
      some: {
        collection: {
          slug: activeCollection,
          status: ContentStatus.PUBLISHED,
        },
      },
    };
  }

  if (query) {
    where.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
      { fabric: { contains: query, mode: "insensitive" } },
    ];
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "price-asc") orderBy = { basePrice: "asc" };
  if (sort === "price-desc") orderBy = { basePrice: "desc" };
  if (sort === "popular") orderBy = { featured: "desc" };

  let products: GalleryProductItem[] = [];
  let collections: GalleryCollectionOption[] = [];
  let total = 0;

  try {
    const [dbProducts, dbCount, dbCollections] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          basePrice: true,
          priceOnRequest: true,
          currency: true,
          media: {
            select: { url: true, isPrimary: true },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
          collections: {
            select: {
              collection: { select: { name: true } },
            },
            take: 1,
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
      prisma.collection.findMany({
        where: { status: ContentStatus.PUBLISHED },
        select: { id: true, name: true, slug: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    total = dbCount;
    collections = dbCollections;
    products = dbProducts.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      basePrice: p.basePrice != null ? Number(p.basePrice) : null,
      priceOnRequest: p.priceOnRequest,
      currency: p.currency || "NGN",
      category: p.collections[0]?.collection?.name || "Signature Collection",
      imageUrl: p.media[0]?.url || "/images/rust1.png",
    }));
  } catch (err) {
    console.warn("Gallery catalog query fallback:", err);
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex flex-col items-center">
      <div className="w-full bg-fiyma-cream overflow-hidden">
        <Navbar />

        <section className="px-6 md:px-16 pt-12 pb-8">
          <h1 className="font-serif text-3xl md:text-5xl font-normal text-fiyma-espresso mb-2">
            Explore the Collection
          </h1>
          <p className="text-xs md:text-sm text-fiyma-espresso/70">
            Pieces for every occasion, every expression, every you...
          </p>
        </section>

        <GalleryCatalog
          products={products}
          collections={collections}
          activeCollection={activeCollection}
          initialQuery={query}
          initialSort={sort}
          currentPage={page}
          totalPages={totalPages}
        />

        <Footer />
      </div>
    </div>
  );
}
