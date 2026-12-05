"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  Plus,
  Minus,
  ShoppingBag,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Check,
  Loader2,
  MessageCircle,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-context";

export interface ProductDetailData {
  id: string;
  name: string;
  slug: string;
  basePrice: number | null;
  priceOnRequest?: boolean;
  currency?: string;
  description?: string;
  shortDescription?: string | null;
  fabric?: string | null;
  careInstructions?: string | null;
  leadTimeDays?: number | null;
  category?: string;
  media?: Array<{
    id?: string;
    url: string;
    alt?: string | null;
    isPrimary?: boolean;
  }>;
  variants?: Array<{
    id: string;
    name: string;
    sku?: string | null;
    priceAdjustment?: number;
    attributes?: Record<string, unknown> | null;
    isAvailable?: boolean;
    stockQuantity?: number | null;
  }>;
  customizationOptions?: Array<{
    id: string;
    name: string;
    key: string;
    type: string;
    required: boolean;
    choices?: unknown;
    priceAdjustment?: number;
  }>;
}

interface ProductDetailProps {
  product: ProductDetailData;
}

const defaultSizes = ["UK 8", "UK 10", "UK 12", "UK 14", "UK 16"];
const defaultColors = [
  { name: "Fiyma Berry", hex: "bg-[#911A4D]" },
  { name: "Deep Plum", hex: "bg-[#2F081E]" },
  { name: "Desert Taupe", hex: "bg-[#CFAE9B]" },
  { name: "Warm Cream", hex: "bg-[#F3E5DC]" },
];

export default function ProductDetail({ product }: ProductDetailProps) {
  const router = useRouter();
  const { addItem, openCheckout } = useCart();

  const initialVariant =
    product.variants?.find(
      (v) => v.isAvailable !== false && (v.stockQuantity == null || v.stockQuantity > 0)
    ) || product.variants?.[0];

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(
    initialVariant?.name || "UK 10"
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    initialVariant?.id || null
  );
  const [selectedColor, setSelectedColor] = useState<string>(defaultColors[0].name);
  const [quantity, setQuantity] = useState(1);
  const [customNotes, setCustomNotes] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isAddedSuccess, setIsAddedSuccess] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [wishlistNotice, setWishlistNotice] = useState<string | null>(null);

  // Accordion state
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    fabric: true,
    production: false,
    sizing: false,
  });

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Resolve media images
  const mediaList =
    product.media && product.media.length > 0
      ? product.media
      : [
          {
            url: "/images/rust1.png",
            alt: product.name,
            isPrimary: true,
          },
          {
            url: "/images/aqua1.png",
            alt: `${product.name} detail view`,
            isPrimary: false,
          },
          {
            url: "/images/elegant_jean2.png",
            alt: `${product.name} styling`,
            isPrimary: false,
          },
          {
            url: "/images/brown_coorporate.png",
            alt: `${product.name} editorial`,
            isPrimary: false,
          },
        ];

  const currentImage = mediaList[selectedImageIndex] || mediaList[0];

  const isPriceOnRequest = Boolean(product.priceOnRequest || product.basePrice == null);
  const basePrice = product.basePrice ?? 0;
  const activeVariant = product.variants?.find((v) => v.id === selectedVariantId);
  const variantAdj = activeVariant?.priceAdjustment || 0;
  const unitPrice = basePrice + variantAdj;
  const isVariantOutOfStock =
    activeVariant?.stockQuantity != null && activeVariant.stockQuantity <= 0;

  const handleWishlistToggle = async () => {
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });

      if (res.status === 401) {
        setWishlistNotice("Sign in to save pieces to your wishlist.");
        setTimeout(() => setWishlistNotice(null), 3500);
        return;
      }

      if (res.ok) {
        setIsFavorite(true);
        setWishlistNotice("Saved to your wishlist.");
        setTimeout(() => setWishlistNotice(null), 2500);
      }
    } catch {
      setWishlistNotice("Unable to update wishlist right now.");
      setTimeout(() => setWishlistNotice(null), 2500);
    }
  };

  // Handle Add To Bag
  const handleAddToBag = async () => {
    if (isPriceOnRequest) {
      router.push(`/contact?piece=${encodeURIComponent(product.name)}`);
      return;
    }

    setIsAdding(true);
    try {
      const success = await addItem({
        productId: product.id,
        variantId: selectedVariantId,
        quantity,
        selectedOptions: {
          size: selectedSize,
          color: selectedColor,
        },
        notes: customNotes.trim() || undefined,
        optimisticProduct: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          basePrice,
          currency: product.currency || "NGN",
          imageUrl: currentImage.url,
        },
        optimisticVariant: activeVariant
          ? {
              id: activeVariant.id,
              name: activeVariant.name,
              sku: activeVariant.sku,
              priceAdjustment: activeVariant.priceAdjustment,
            }
          : null,
      });

      if (success) {
        setIsAddedSuccess(true);
        setTimeout(() => setIsAddedSuccess(false), 2500);
      }
    } finally {
      setIsAdding(false);
    }
  };

  // Handle Order Now -> add to bag and open checkout details step
  const handleOrderNow = async () => {
    if (isPriceOnRequest) {
      router.push(`/contact?piece=${encodeURIComponent(product.name)}`);
      return;
    }

    setIsAdding(true);
    try {
      const success = await addItem({
        productId: product.id,
        variantId: selectedVariantId,
        quantity,
        selectedOptions: {
          size: selectedSize,
          color: selectedColor,
        },
        notes: customNotes.trim() || undefined,
        optimisticProduct: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          basePrice,
          currency: product.currency || "NGN",
          imageUrl: currentImage.url,
        },
        optimisticVariant: activeVariant
          ? {
              id: activeVariant.id,
              name: activeVariant.name,
              sku: activeVariant.sku,
              priceAdjustment: activeVariant.priceAdjustment,
            }
          : null,
      });

      if (success) {
        openCheckout();
      }
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="w-full">
      {/* Product Detail Grid */}
      <section className="px-6 md:px-16 py-8 grid grid-cols-1 lg:grid-cols-12 gap-10 border-b border-fiyma-taupe/20">
        {/* Left: Thumbnail Selector + Main Image */}
        <div className="lg:col-span-7 flex flex-col md:flex-row gap-4">
          {/* Thumbnails vertical stack */}
          <div className="flex md:flex-col gap-3 order-2 md:order-1 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
            {mediaList.map((thumb, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImageIndex(idx)}
                aria-label={`View image ${idx + 1}`}
                className={`w-16 h-20 bg-fiyma-taupe/20 border shrink-0 relative overflow-hidden transition-all cursor-pointer ${
                  selectedImageIndex === idx
                    ? "border-fiyma-berry ring-1 ring-fiyma-berry"
                    : "border-fiyma-taupe/40 opacity-70 hover:opacity-100"
                }`}
              >
                {thumb.url ? (
                  <Image
                    src={thumb.url}
                    alt={thumb.alt || `Thumbnail ${idx + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-fiyma-taupe italic">
                    [{idx + 1}]
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Main Image Viewer */}
          <div className="relative flex-1 h-[450px] md:h-[550px] bg-fiyma-taupe/10 border border-fiyma-taupe/30 flex items-center justify-center order-1 md:order-2 overflow-hidden shadow-sm">
            {currentImage.url ? (
              <Image
                src={currentImage.url}
                alt={currentImage.alt || product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 55vw"
                priority
                className="object-cover transition-transform duration-500 hover:scale-105"
              />
            ) : (
              <div className="text-center p-6">
                <span className="font-serif text-lg text-fiyma-espresso">
                  {product.name}
                </span>
              </div>
            )}

            {/* Favorite button */}
            <button
              type="button"
              onClick={handleWishlistToggle}
              aria-label={isFavorite ? "Saved to wishlist" : "Add to wishlist"}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-fiyma-cream/90 flex items-center justify-center text-fiyma-espresso hover:text-fiyma-berry shadow-sm transition-all hover:scale-110 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isFavorite
                    ? "fill-fiyma-berry text-fiyma-berry"
                    : "text-fiyma-espresso"
                }`}
              />
            </button>

            {wishlistNotice && (
              <div className="absolute top-16 right-4 bg-fiyma-plum text-fiyma-cream text-[11px] px-3 py-1.5 shadow-md">
                {wishlistNotice}
              </div>
            )}
          </div>
        </div>

        {/* Right: Product Details & Purchase Form */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            {/* Title & Category */}
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs uppercase tracking-widest text-fiyma-berry font-semibold">
                {product.category || "Collection"}
              </span>
            </div>

            <h1 className="font-serif text-3xl md:text-4xl font-normal text-fiyma-espresso mb-2">
              {product.name}
            </h1>

            {/* Price */}
            {isPriceOnRequest ? (
              <p className="text-xl font-serif font-semibold text-fiyma-berry mb-4">
                Price on Bespoke Request
              </p>
            ) : (
              <p className="text-2xl font-serif font-bold text-fiyma-espresso mb-4">
                ₦{unitPrice.toLocaleString()}{" "}
                <span className="text-xs font-normal text-fiyma-espresso/60 uppercase">
                  {product.currency || "NGN"}
                </span>
              </p>
            )}

            {/* Short Description */}
            <p className="text-xs md:text-sm text-fiyma-espresso/80 leading-relaxed mb-6">
              {product.description ||
                product.shortDescription ||
                "A tailored masterclass designed for the modern woman who leads with grace and quiet power."}
            </p>

            {/* Key Luxury Feature Badges */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-fiyma-espresso/70 mb-6 pb-6 border-b border-fiyma-taupe/30">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-fiyma-berry" />{" "}
                {product.fabric || "Luxury Tailored Textile"}
              </span>
              <span className="flex items-center gap-1">✦ Fully Lined Interior</span>
              <span className="flex items-center gap-1">✦ Made to Measure</span>
            </div>

            {/* Select Color */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-fiyma-espresso">
                  Select Color:{" "}
                  <span className="font-normal text-fiyma-berry">
                    {selectedColor}
                  </span>
                </label>
              </div>
              <div className="flex items-center gap-3">
                {defaultColors.map((color, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedColor(color.name)}
                    aria-label={`Select ${color.name}`}
                    className={`w-8 h-8 rounded-full ${color.hex} transition-all cursor-pointer ${
                      selectedColor === color.name
                        ? "ring-2 ring-offset-2 ring-fiyma-berry scale-110 shadow-sm"
                        : "opacity-80 hover:opacity-100 hover:scale-105"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Select Size / Variant */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-fiyma-espresso">
                  Select Size
                </label>
                <button
                  type="button"
                  onClick={() => toggleAccordion("sizing")}
                  className="text-[11px] text-fiyma-berry underline hover:text-fiyma-espresso cursor-pointer"
                >
                  Size Guide
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {product.variants && product.variants.length > 0
                  ? product.variants.map((v) => {
                      const isSelected = selectedVariantId === v.id;
                      const outOfStock =
                        v.stockQuantity != null && v.stockQuantity <= 0;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            setSelectedVariantId(v.id);
                            setSelectedSize(v.name);
                          }}
                          className={`px-4 py-2.5 text-xs font-medium border transition-all ${
                            outOfStock
                              ? "opacity-40 cursor-not-allowed line-through bg-fiyma-cream text-fiyma-espresso/50 border-fiyma-taupe/30"
                              : isSelected
                              ? "bg-fiyma-berry text-fiyma-cream border-fiyma-berry shadow-sm cursor-pointer"
                              : "bg-fiyma-cream-light text-fiyma-espresso border-fiyma-taupe/40 hover:border-fiyma-berry cursor-pointer"
                          }`}
                        >
                          {v.name}
                        </button>
                      );
                    })
                  : defaultSizes.map((size) => {
                      const isSelected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`px-4 py-2.5 text-xs font-medium border transition-all cursor-pointer ${
                            isSelected
                              ? "bg-fiyma-berry text-fiyma-cream border-fiyma-berry shadow-sm"
                              : "bg-fiyma-cream-light text-fiyma-espresso border-fiyma-taupe/40 hover:border-fiyma-berry"
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
              </div>
            </div>

            {!isPriceOnRequest && (
              <>
                {/* Quantity Selector */}
                <div className="mb-6 flex items-center gap-4">
                  <label className="text-xs font-semibold uppercase tracking-wider text-fiyma-espresso">
                    Quantity:
                  </label>
                  <div className="flex items-center border border-fiyma-taupe/40 bg-fiyma-cream-light">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 flex items-center justify-center text-fiyma-espresso hover:bg-fiyma-taupe/20 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-xs font-semibold">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="w-8 h-8 flex items-center justify-center text-fiyma-espresso hover:bg-fiyma-taupe/20 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Custom Notes / Bespoke Requests */}
                <div className="mb-8">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-fiyma-espresso/80 mb-1">
                    Custom Measurements or Tailoring Notes (Optional)
                  </label>
                  <textarea
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    placeholder="e.g. Bust 36, Waist 28, Desired length 45 inches..."
                    rows={2}
                    className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs p-3 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>
              </>
            )}

            {/* Action Buttons */}
            <div className="space-y-3 mb-8">
              {isPriceOnRequest ? (
                <Link
                  href={`/contact?piece=${encodeURIComponent(product.name)}`}
                  className="w-full bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider py-4 transition-all shadow-md flex items-center justify-center gap-2 font-medium"
                >
                  <MessageCircle className="w-4 h-4" />
                  Request Bespoke Quote →
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleAddToBag}
                    disabled={isAdding || isVariantOutOfStock}
                    className="w-full bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider py-4 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 font-medium"
                  >
                    {isVariantOutOfStock ? (
                      "Selected Size Out of Stock"
                    ) : isAdding ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Adding to Bag...
                      </>
                    ) : isAddedSuccess ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-300" />
                        Added to Bag!
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        Add to Bag · ₦{(unitPrice * quantity).toLocaleString()}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleOrderNow}
                    disabled={isAdding || isVariantOutOfStock}
                    className="w-full bg-fiyma-cream-light hover:bg-fiyma-cream text-fiyma-espresso border border-fiyma-taupe/50 text-xs uppercase tracking-wider py-3.5 transition-all text-center cursor-pointer shadow-xs disabled:opacity-60 font-medium"
                  >
                    Order Now & Checkout →
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Accordions */}
          <div className="border-t border-fiyma-taupe/30 divide-y divide-fiyma-taupe/20 text-xs">
            {/* Fabric & Care */}
            <div className="py-3">
              <button
                type="button"
                onClick={() => toggleAccordion("fabric")}
                className="w-full flex justify-between items-center font-medium text-left hover:text-fiyma-berry cursor-pointer"
              >
                <span>Fabric & Care</span>
                {openAccordions.fabric ? (
                  <ChevronUp className="w-4 h-4 text-fiyma-espresso/60" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-fiyma-espresso/60" />
                )}
              </button>
              {openAccordions.fabric && (
                <div className="pt-2 text-fiyma-espresso/70 leading-relaxed space-y-1">
                  <p>
                    •{" "}
                    {product.fabric ||
                      "Crafted from 100% premium raw silk and lightweight tropical wool blend."}
                  </p>
                  <p>
                    •{" "}
                    {product.careInstructions ||
                      "Dry clean only. Store on padded hangers away from direct sunlight."}
                  </p>
                </div>
              )}
            </div>

            {/* Production & Delivery */}
            <div className="py-3">
              <button
                type="button"
                onClick={() => toggleAccordion("production")}
                className="w-full flex justify-between items-center font-medium text-left hover:text-fiyma-berry cursor-pointer"
              >
                <span>Production & Delivery</span>
                {openAccordions.production ? (
                  <ChevronUp className="w-4 h-4 text-fiyma-espresso/60" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-fiyma-espresso/60" />
                )}
              </button>
              {openAccordions.production && (
                <div className="pt-2 text-fiyma-espresso/70 leading-relaxed space-y-1">
                  <p>
                    • Made to Order: Tailored specifically to your size within{" "}
                    {product.leadTimeDays || 7} business days.
                  </p>
                  <p>
                    • Nationwide delivery across Nigeria via insured express courier (24–48 hours after production).
                  </p>
                  <p>• Worldwide shipping available via DHL Express.</p>
                </div>
              )}
            </div>

            {/* Size Guide */}
            <div className="py-3">
              <button
                type="button"
                onClick={() => toggleAccordion("sizing")}
                className="w-full flex justify-between items-center font-medium text-left hover:text-fiyma-berry cursor-pointer"
              >
                <span>Size Guide & Fit</span>
                {openAccordions.sizing ? (
                  <ChevronUp className="w-4 h-4 text-fiyma-espresso/60" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-fiyma-espresso/60" />
                )}
              </button>
              {openAccordions.sizing && (
                <div className="pt-2 text-fiyma-espresso/70 leading-relaxed space-y-1">
                  <p>• UK 8: Bust 32&quot; | Waist 25&quot; | Hip 35&quot;</p>
                  <p>• UK 10: Bust 34&quot; | Waist 27&quot; | Hip 37&quot;</p>
                  <p>• UK 12: Bust 36&quot; | Waist 29&quot; | Hip 39&quot;</p>
                  <p>• UK 14: Bust 38&quot; | Waist 31&quot; | Hip 41&quot;</p>
                  <p>• UK 16: Bust 40&quot; | Waist 33&quot; | Hip 43&quot;</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
