"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Heart, Search } from "lucide-react";

export interface GalleryProductItem {
  id: string;
  name: string;
  slug: string;
  basePrice: number | null;
  priceOnRequest: boolean;
  currency: string;
  category: string;
  imageUrl: string;
}

export interface GalleryCollectionOption {
  id: string;
  name: string;
  slug: string;
}

interface GalleryCatalogProps {
  products: GalleryProductItem[];
  collections: GalleryCollectionOption[];
  activeCollection: string;
  initialQuery: string;
  initialSort: string;
  currentPage: number;
  totalPages: number;
}

export default function GalleryCatalog({
  products,
  collections,
  activeCollection,
  initialQuery,
  initialSort,
  currentPage,
  totalPages,
}: GalleryCatalogProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState(initialQuery);
  const [wishlistedIds, setWishlistedIds] = useState<Record<string, boolean>>({});
  const [wishlistNotice, setWishlistNotice] = useState<string | null>(null);

  const navigateWithParams = (updates: {
    collection?: string;
    q?: string;
    sort?: string;
    page?: number;
  }) => {
    const params = new URLSearchParams();
    const col =
      updates.collection !== undefined ? updates.collection : activeCollection;
    const q = updates.q !== undefined ? updates.q : searchTerm;
    const sort = updates.sort !== undefined ? updates.sort : initialSort;
    const page = updates.page !== undefined ? updates.page : 1;

    if (col && col !== "all") params.set("collection", col);
    if (q.trim()) params.set("q", q.trim());
    if (sort && sort !== "newest") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));

    const queryString = params.toString();
    router.push(queryString ? `/gallery?${queryString}` : "/gallery");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithParams({ q: searchTerm, page: 1 });
  };

  const handleWishlistClick = async (
    e: React.MouseEvent,
    productId: string,
    productName: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      if (res.status === 401) {
        setWishlistNotice("Sign in to save pieces to your wishlist.");
        setTimeout(() => setWishlistNotice(null), 3000);
        return;
      }

      if (res.ok) {
        setWishlistedIds((prev) => ({ ...prev, [productId]: true }));
        setWishlistNotice(`Saved "${productName}" to wishlist.`);
        setTimeout(() => setWishlistNotice(null), 2500);
      }
    } catch {
      setWishlistNotice("Could not save item to wishlist.");
      setTimeout(() => setWishlistNotice(null), 2500);
    }
  };

  return (
    <>
      {/* Filters & Search */}
      <section className="px-6 md:px-16 pb-8 space-y-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigateWithParams({ collection: "all", page: 1 })}
            className={`text-xs px-5 py-2 rounded-full font-medium transition-colors cursor-pointer ${
              activeCollection === "all"
                ? "bg-fiyma-berry text-fiyma-cream shadow-sm"
                : "bg-fiyma-taupe/20 hover:bg-fiyma-taupe/30 text-fiyma-espresso border border-fiyma-taupe/40"
            }`}
          >
            All
          </button>

          {collections.map((col) => {
            const isActive = activeCollection === col.slug;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() =>
                  navigateWithParams({ collection: col.slug, page: 1 })
                }
                className={`text-xs px-5 py-2 rounded-full font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-fiyma-berry text-fiyma-cream shadow-sm"
                    : "bg-fiyma-taupe/20 hover:bg-fiyma-taupe/30 text-fiyma-espresso border border-fiyma-taupe/40"
                }`}
              >
                {col.name}
              </button>
            );
          })}
        </div>

        {/* Search bar & Sort Dropdown */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col md:flex-row gap-3"
        >
          <div className="relative flex-1 flex">
            <Search className="w-4 h-4 text-fiyma-espresso/40 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, fabric, or description..."
              className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs pl-10 pr-24 py-3 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-[11px] uppercase tracking-wider font-medium cursor-pointer transition-colors"
            >
              Search
            </button>
          </div>
          <div className="w-full md:w-52">
            <select
              value={initialSort}
              onChange={(e) =>
                navigateWithParams({ sort: e.target.value, page: 1 })
              }
              aria-label="Sort products"
              className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-4 py-3 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
            >
              <option value="newest">Newest</option>
              <option value="popular">Featured &amp; Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </form>

        {wishlistNotice && (
          <div className="p-2.5 bg-fiyma-plum text-fiyma-cream text-xs inline-block shadow-xs">
            {wishlistNotice}
          </div>
        )}
      </section>

      {/* Gallery Grid */}
      <section className="px-6 md:px-16 pb-16">
        {products.length === 0 ? (
          <div className="bg-fiyma-cream-light border border-fiyma-taupe/30 p-12 text-center space-y-3">
            <h3 className="font-serif text-xl text-fiyma-espresso">
              No pieces found
            </h3>
            <p className="text-xs text-fiyma-espresso/70 max-w-md mx-auto">
              No active designs matched your current filter or search. Reset your filters to explore all available pieces.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                router.push("/gallery");
              }}
              className="mt-2 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider px-6 py-2.5 font-medium cursor-pointer"
            >
              View All Pieces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {products.map((item) => {
              const priceLabel =
                item.priceOnRequest || item.basePrice == null
                  ? "Price on request"
                  : `₦${item.basePrice.toLocaleString()}`;
              const saved = Boolean(wishlistedIds[item.id]);

              return (
                <Link
                  key={item.id}
                  href={`/gallery/${item.slug || item.id}`}
                  className="flex flex-col group cursor-pointer"
                >
                  <div className="relative w-full h-[400px] bg-fiyma-taupe/20 border border-fiyma-taupe/30 mb-3 overflow-hidden">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <button
                      type="button"
                      onClick={(e) => handleWishlistClick(e, item.id, item.name)}
                      aria-label={`Save ${item.name} to wishlist`}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-fiyma-cream/90 flex items-center justify-center text-fiyma-espresso hover:text-fiyma-berry shadow-sm transition-colors cursor-pointer"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          saved ? "fill-fiyma-berry text-fiyma-berry" : ""
                        }`}
                      />
                    </button>
                  </div>

                  <h3 className="font-serif text-base font-semibold text-fiyma-espresso group-hover:text-fiyma-berry transition-colors">
                    {item.name}
                  </h3>
                  <p className="text-xs text-fiyma-espresso/60 mt-0.5">
                    {item.category} ·{" "}
                    <span className="font-medium text-fiyma-espresso">
                      {priceLabel}
                    </span>
                  </p>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-16 text-xs font-semibold">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => navigateWithParams({ page: pageNum })}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  pageNum === currentPage
                    ? "bg-fiyma-berry text-fiyma-cream shadow-sm"
                    : "hover:bg-fiyma-taupe/20 text-fiyma-espresso"
                }`}
              >
                {pageNum}
              </button>
            ))}
            {currentPage < totalPages && (
              <button
                type="button"
                onClick={() => navigateWithParams({ page: currentPage + 1 })}
                className="text-fiyma-espresso hover:text-fiyma-berry ml-2 cursor-pointer"
                aria-label="Next page"
              >
                →
              </button>
            )}
          </div>
        )}
      </section>
    </>
  );
}
