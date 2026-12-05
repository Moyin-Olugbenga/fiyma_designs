import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import Navbar from "@/components/ui/navbar";
import Footer from "@/components/ui/footer";
import ProductDetail, {
  ProductDetailData,
} from "@/components/products/product-detail";
import { prisma } from "@/app/lib/prisma";
import { ProductStatus } from "@/app/generated/prisma/enums";

interface GalleryItemPageProps {
  params: Promise<{ id: string }>;
}

export default async function GalleryItemPage({
  params,
}: GalleryItemPageProps) {
  const { id } = await params;

  const [dbProduct, relatedDbProducts] = await Promise.all([
    prisma.product
      .findFirst({
        where: {
          OR: [{ id }, { slug: id }],
          status: ProductStatus.ACTIVE,
        },
        include: {
          media: { orderBy: { sortOrder: "asc" } },
          variants: { where: { isAvailable: true } },
          customizationOptions: { orderBy: { sortOrder: "asc" } },
          collections: { include: { collection: true } },
        },
      })
      .catch(() => null),
    prisma.product
      .findMany({
        where: {
          status: ProductStatus.ACTIVE,
          NOT: { OR: [{ id }, { slug: id }] },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          basePrice: true,
          priceOnRequest: true,
          media: {
            select: { url: true, isPrimary: true },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
          },
          collections: {
            select: { collection: { select: { name: true } } },
            take: 1,
          },
        },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        take: 4,
      })
      .catch(() => []),
  ]);

  if (!dbProduct) {
    notFound();
  }

  const productData: ProductDetailData = {
    id: dbProduct.id,
    name: dbProduct.name,
    slug: dbProduct.slug,
    basePrice: dbProduct.basePrice != null ? Number(dbProduct.basePrice) : null,
    priceOnRequest: dbProduct.priceOnRequest,
    currency: dbProduct.currency || "NGN",
    description: dbProduct.description,
    shortDescription: dbProduct.shortDescription,
    fabric: dbProduct.fabric,
    careInstructions: dbProduct.careInstructions,
    leadTimeDays: dbProduct.leadTimeDays,
    category: dbProduct.collections[0]?.collection?.name || "Collection",
    media: dbProduct.media.map((m) => ({
      id: m.id,
      url: m.url,
      alt: m.alt,
      isPrimary: m.isPrimary,
    })),
    variants: dbProduct.variants.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      priceAdjustment: Number(v.priceAdjustment || 0),
      attributes: v.attributes as Record<string, unknown> | null,
      isAvailable: v.isAvailable,
      stockQuantity: v.stockQuantity,
    })),
  };

  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex flex-col items-center">
      <div className="w-full bg-fiyma-cream overflow-hidden">
        <Navbar />

        {/* Breadcrumb */}
        <div className="px-6 md:px-16 pt-6 pb-2 text-xs text-fiyma-espresso/60 flex items-center gap-2">
          <Link href="/" className="hover:text-fiyma-berry transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link
            href="/gallery"
            className="hover:text-fiyma-berry transition-colors"
          >
            Gallery
          </Link>
          <span>/</span>
          <span className="text-fiyma-espresso font-medium">
            {productData.name}
          </span>
        </div>

        {/* Interactive Product Detail */}
        <ProductDetail product={productData} />

        {/* Recommendation Section */}
        {relatedDbProducts.length > 0 && (
          <section className="px-6 md:px-16 py-16">
            <h2 className="font-serif text-2xl text-fiyma-espresso mb-8">
              You May Also Love
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {relatedDbProducts.map((item) => {
                const imgUrl = item.media[0]?.url || "/images/rust1.png";
                const category =
                  item.collections[0]?.collection?.name || "Collection";
                const priceText =
                  item.priceOnRequest || item.basePrice == null
                    ? "Price on request"
                    : `₦${Number(item.basePrice).toLocaleString()}`;

                return (
                  <Link
                    key={item.id}
                    href={`/gallery/${item.slug || item.id}`}
                    className="flex flex-col group cursor-pointer"
                  >
                    <div className="w-full h-72 bg-fiyma-taupe/20 border border-fiyma-taupe/30 relative overflow-hidden mb-3">
                      <Image
                        src={imgUrl}
                        alt={item.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 25vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <h3 className="font-serif text-sm font-semibold text-fiyma-espresso group-hover:text-fiyma-berry transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-xs text-fiyma-espresso/60 mt-0.5">
                      {category} ·{" "}
                      <span className="font-medium text-fiyma-espresso">
                        {priceText}
                      </span>
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <Footer />
      </div>
    </div>
  );
}
