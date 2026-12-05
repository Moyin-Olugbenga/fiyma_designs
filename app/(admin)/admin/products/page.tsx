"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  Package,
  Plus,
  Search,
  Filter,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ExternalLink,
  Sparkles,
  Layers,
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  type: string;
  status: string;
  basePrice: number | null;
  currency: string;
  fabric: string | null;
  featured: boolean;
  leadTimeDays: number | null;
  createdAt: string;
  media: Array<{ id: string; url: string; alt: string | null; isPrimary: boolean }>;
  variants: Array<{ id: string; name: string; priceAdjustment: number; stockQuantity: number | null }>;
  collections: Array<{ collection: { id: string; name: string } }>;
}

interface CollectionOption {
  id: string;
  name: string;
  slug: string;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<CollectionOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [productType, setProductType] = useState("MADE_TO_ORDER");
  const [status, setStatus] = useState("ACTIVE");
  const [basePrice, setBasePrice] = useState<string>("150000");
  const [fabric, setFabric] = useState("");
  const [careInstructions, setCareInstructions] = useState("Specialist dry clean only.");
  const [leadTimeDays, setLeadTimeDays] = useState<number>(7);
  const [featured, setFeatured] = useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("");
  const [imageUrl, setImageUrl] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [sizesInput, setSizesInput] = useState("UK 8, UK 10, UK 12, UK 14, UK 16");

  // Fetch Collections & Products
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (statusFilter !== "ALL") params.set("status", statusFilter);

      const res = await fetch(`/api/admin/product?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      } else {
        const err = await res.json();
        setErrorMessage(err.error || "Failed to load catalog products.");
      }
    } catch (err: any) {
      setErrorMessage("Network error fetching products.");
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    async function loadCollections() {
      try {
        const res = await fetch("/api/admin/collections");
        if (res.ok) {
          const data = await res.json();
          setCollections(data.collections || []);
          if (data.collections?.length > 0) {
            setSelectedCollectionId(data.collections[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load collections:", err);
      }
    }
    loadCollections();
  }, []);

  // Auto-slugify product name
  const handleNameChange = (val: string) => {
    setName(val);
    const autoSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setSlug(autoSlug);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    // Build variants from sizes
    const sizes = sizesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const variantsPayload = sizes.map((sizeName) => ({
      name: sizeName,
      sku: sku ? `${sku}-${sizeName.replace(/\s+/g, "")}` : undefined,
      attributes: { size: sizeName },
      priceAdjustment: 0,
      stockQuantity: 10,
      isAvailable: true,
    }));

    const mediaPayload = imageUrl.trim()
      ? [
          {
            url: imageUrl.trim(),
            alt: `${name} primary look`,
            type: "IMAGE" as const,
            sortOrder: 0,
            isPrimary: true,
          },
        ]
      : [];

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      sku: sku.trim() || undefined,
      type: productType,
      status: status,
      basePrice: parseFloat(basePrice) || 0,
      currency: "NGN",
      priceOnRequest: false,
      fabric: fabric.trim() || undefined,
      careInstructions: careInstructions.trim() || undefined,
      leadTimeDays: leadTimeDays || 7,
      featured,
      collectionIds: selectedCollectionId ? [selectedCollectionId] : [],
      shortDescription: shortDescription.trim() || undefined,
      description: description.trim() || "Exquisite bespoke luxury piece.",
      variants: variantsPayload,
      media: mediaPayload,
      customizationOptions: [],
    };

    try {
      const res = await fetch("/api/admin/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const responseData = await res.json();

      if (res.status === 201) {
        setSuccessMessage(`Product "${name}" was created successfully.`);
        setIsModalOpen(false);
        // Reset form
        setName("");
        setSlug("");
        setSku("");
        setImageUrl("");
        setDescription("");
        setShortDescription("");
        fetchProducts();
        setTimeout(() => setSuccessMessage(null), 4000);
      } else if (res.status === 409) {
        setErrorMessage(responseData.error || "Slug or SKU already exists.");
      } else if (res.status === 400) {
        setErrorMessage(
          responseData.error || "Validation error. Please verify all inputs."
        );
      } else if (res.status === 403) {
        setErrorMessage("Permission denied. Admin role required.");
      } else {
        setErrorMessage(responseData.error || "An unexpected error occurred.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Network error submitting product.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: string, productName: string) => {
    if (!confirm(`Are you sure you want to delete or archive "${productName}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/product/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage(data.message || `Piece "${productName}" removed.`);
        fetchProducts();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setErrorMessage(data.error || "Failed to delete piece.");
      }
    } catch (err) {
      setErrorMessage("Network error deleting piece.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-fiyma-taupe/30">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-fiyma-espresso">
            Catalog Pieces
          </h1>
          <p className="text-xs text-fiyma-espresso/70 mt-1">
            Manage your ready-to-wear, made-to-order, and bespoke luxury designs.
          </p>
        </div>

        <button
          onClick={() => {
            setErrorMessage(null);
            setIsModalOpen(true);
          }}
          className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs tracking-wider uppercase px-4 py-2.5 transition-all shadow-sm flex items-center gap-2 cursor-pointer w-fit font-medium"
        >
          <Plus className="w-3.5 h-3.5" />
          Add New Piece
        </button>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between rounded">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)}>✕</button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between rounded">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)}>✕</button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-fiyma-cream-light p-4 border border-fiyma-taupe/30 rounded flex flex-col md:flex-row gap-4 items-center justify-between shadow-xs">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
          {["ALL", "ACTIVE", "DRAFT", "ARCHIVED"].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`text-xs px-3.5 py-1.5 rounded transition-all font-medium cursor-pointer ${
                statusFilter === tab
                  ? "bg-fiyma-berry text-fiyma-cream shadow-xs"
                  : "bg-fiyma-cream text-fiyma-espresso hover:bg-fiyma-taupe/20"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-fiyma-espresso/40" />
          <input
            type="text"
            placeholder="Search by name, SKU, fabric..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-fiyma-cream-light border border-fiyma-taupe/30 rounded shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-fiyma-espresso/50 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-fiyma-berry mb-2" />
            Loading catalog pieces...
          </div>
        ) : products.length === 0 ? (
          <div className="py-20 text-center text-fiyma-espresso/50 text-xs">
            <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No pieces found matching criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-fiyma-cream/40 border-b border-fiyma-taupe/30 text-[10px] text-fiyma-espresso/70 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Piece</th>
                  <th className="py-3 px-4 font-semibold">Collection</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Base Price</th>
                  <th className="py-3 px-4 font-semibold">Variants / Sizes</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fiyma-taupe/15">
                {products.map((p) => {
                  const primaryImage =
                    p.media.find((m) => m.isPrimary)?.url ||
                    p.media[0]?.url ||
                    null;

                  const statusColors: Record<string, string> = {
                    ACTIVE: "bg-emerald-50 text-emerald-800 border-emerald-200",
                    DRAFT: "bg-amber-50 text-amber-800 border-amber-200",
                    ARCHIVED: "bg-fiyma-cream text-fiyma-espresso border-fiyma-taupe/40",
                  };

                  return (
                    <tr key={p.id} className="hover:bg-fiyma-cream/20">
                      {/* Image + Title */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-12 bg-fiyma-taupe/20 border border-fiyma-taupe/30 rounded shrink-0 overflow-hidden relative">
                            {primaryImage ? (
                              <img
                                src={primaryImage}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-fiyma-taupe italic">
                                N/A
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-serif font-semibold text-fiyma-espresso text-xs">
                              {p.name}
                            </p>
                            <span className="text-[10px] font-mono text-fiyma-espresso/50">
                              {p.sku || p.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Collection */}
                      <td className="py-3 px-4 font-medium text-fiyma-espresso/80">
                        {p.collections[0]?.collection?.name || "General"}
                      </td>

                      {/* Type */}
                      <td className="py-3 px-4 text-[11px] text-fiyma-espresso/70">
                        {p.type.replace(/_/g, " ")}
                      </td>

                      {/* Price */}
                      <td className="py-3 px-4 font-semibold">
                        ₦{Number(p.basePrice || 0).toLocaleString()}
                      </td>

                      {/* Sizes */}
                      <td className="py-3 px-4 text-fiyma-espresso/70">
                        {p.variants.length > 0 ? (
                          <span className="bg-fiyma-taupe/20 px-2 py-0.5 rounded text-[10px]">
                            {p.variants.length} sizes (
                            {p.variants.map((v) => v.name).join(", ")})
                          </span>
                        ) : (
                          <span className="text-fiyma-espresso/40">Standard</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                            statusColors[p.status] || "bg-fiyma-cream text-fiyma-espresso border-fiyma-taupe/30"
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={`/gallery/${p.slug || p.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 text-fiyma-espresso/60 hover:text-fiyma-berry transition-colors"
                            title="View on customer store"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1 text-fiyma-espresso/50 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Delete or Archive piece"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-fiyma-plum/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-fiyma-cream-light w-full max-w-2xl rounded-sm border border-fiyma-taupe/40 shadow-2xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-fiyma-taupe/30">
              <div>
                <h2 className="font-serif text-lg font-bold text-fiyma-espresso">
                  Add New Catalog Piece
                </h2>
                <p className="text-xs text-fiyma-espresso/60">
                  Publish a new ready-to-wear, made-to-order, or bespoke garment.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error in modal */}
            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Piece Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. The Imperial Velvet Blazer"
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="e.g. imperial-velvet-blazer"
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    SKU Code
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. FYM-BLZ-009"
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Base Price (NGN) *
                  </label>
                  <input
                    type="number"
                    required
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Collection / Lookbook
                  </label>
                  <select
                    value={selectedCollectionId}
                    onChange={(e) => setSelectedCollectionId(e.target.value)}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  >
                    <option value="">No Collection</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Product Type
                  </label>
                  <select
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  >
                    <option value="MADE_TO_ORDER">Made to Order</option>
                    <option value="READY_TO_WEAR">Ready to Wear</option>
                    <option value="BESPOKE">Bespoke</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  >
                    <option value="ACTIVE">Active (Live in Store)</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Lead Time (Days)
                  </label>
                  <input
                    type="number"
                    value={leadTimeDays}
                    onChange={(e) => setLeadTimeDays(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Primary Look Image URL (Cloudinary / Asset URL)
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/... or /images/rust1.png"
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Available Sizes (comma-separated variants)
                </label>
                <input
                  type="text"
                  value={sizesInput}
                  onChange={(e) => setSizesInput(e.target.value)}
                  placeholder="UK 8, UK 10, UK 12, UK 14, UK 16"
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Fabric & Material
                  </label>
                  <input
                    type="text"
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    placeholder="e.g. 100% Pure Raw Silk with Silk Lining"
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Care Instructions
                  </label>
                  <input
                    type="text"
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Full Editorial Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="A tailored masterclass designed for the modern queen..."
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-fiyma-taupe/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-fiyma-taupe/40 text-fiyma-espresso hover:bg-fiyma-cream rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream rounded font-medium flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create & Publish Piece"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
