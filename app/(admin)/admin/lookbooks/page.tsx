"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Layers,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ExternalLink,
  Sparkles,
  Eye,
} from "lucide-react";

interface Collection {
  id: string;
  name: string;
  slug: string;
  headline: string | null;
  description: string | null;
  heroImageUrl: string | null;
  mobileHeroImageUrl: string | null;
  sortOrder: number;
  isFeatured: boolean;
  status: string;
  createdAt: string;
  _count?: { products: number };
}

export default function AdminLookbooksPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [heroImageUrl, setHeroImageUrl] = useState("");
  const [mobileHeroImageUrl, setMobileHeroImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(1);
  const [status, setStatus] = useState("PUBLISHED");
  const [isFeatured, setIsFeatured] = useState(false);

  const fetchCollections = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/collections");
      if (res.ok) {
        const data = await res.json();
        setCollections(data.collections || []);
      } else {
        const err = await res.json();
        setErrorMessage(err.error || "Failed to load lookbook collections.");
      }
    } catch {
      setErrorMessage("Network error fetching lookbook collections.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  const handleNameChange = (val: string) => {
    setName(val);
    const autoSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setSlug(autoSlug);
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      headline: headline.trim() || undefined,
      description: description.trim() || undefined,
      heroImageUrl: heroImageUrl.trim() || undefined,
      mobileHeroImageUrl: mobileHeroImageUrl.trim() || undefined,
      sortOrder: Number(sortOrder) || 0,
      status,
      isFeatured,
    };

    try {
      const res = await fetch("/api/admin/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.status === 201) {
        setSuccessMessage(`Lookbook collection "${name}" published.`);
        setIsModalOpen(false);
        // Reset form
        setName("");
        setSlug("");
        setHeadline("");
        setDescription("");
        setHeroImageUrl("");
        setMobileHeroImageUrl("");
        fetchCollections();
        setTimeout(() => setSuccessMessage(null), 4000);
      } else if (res.status === 409) {
        setErrorMessage("A lookbook collection with this slug already exists.");
      } else if (res.status === 403) {
        setErrorMessage("Access Denied: Admin MANAGE_CONTENT permission required.");
      } else {
        setErrorMessage(data.error || "Failed to create collection.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Network error submitting collection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCollection = async (id: string, collName: string) => {
    if (!confirm(`Are you sure you want to delete collection "${collName}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/collections/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setSuccessMessage(data.message || `Collection "${collName}" deleted.`);
        fetchCollections();
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setErrorMessage(data.error || "Failed to delete collection.");
      }
    } catch {
      setErrorMessage("Network error deleting collection.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-fiyma-taupe/30">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-fiyma-espresso">
            Lookbooks & Collections
          </h1>
          <p className="text-xs text-fiyma-espresso/70 mt-1">
            Curate signature editorial collections, hero banners, and lookbook showcases.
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
          Create Lookbook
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

      {/* Collections Grid */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-fiyma-espresso/50 text-xs bg-fiyma-cream-light rounded border border-fiyma-taupe/30">
          <Loader2 className="w-6 h-6 animate-spin text-fiyma-berry mb-2" />
          Loading lookbook collections...
        </div>
      ) : collections.length === 0 ? (
        <div className="py-20 text-center text-fiyma-espresso/50 text-xs bg-fiyma-cream-light rounded border border-fiyma-taupe/30">
          <Layers className="w-8 h-8 mx-auto mb-2 opacity-30" />
          No lookbook collections created yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collections.map((c) => (
            <div
              key={c.id}
              className="bg-fiyma-cream-light border border-fiyma-taupe/30 rounded shadow-xs overflow-hidden flex flex-col justify-between"
            >
              {/* Hero Image Preview */}
              <div className="h-44 bg-fiyma-taupe/20 relative overflow-hidden border-b border-fiyma-taupe/20">
                {c.heroImageUrl ? (
                  <img
                    src={c.heroImageUrl}
                    alt={c.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-fiyma-taupe italic">
                    [ No Hero Image Provided ]
                  </div>
                )}
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border shadow-xs ${
                      c.status === "PUBLISHED"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    {c.status}
                  </span>
                  {c.isFeatured && (
                    <span className="bg-fiyma-berry text-fiyma-cream px-2 py-0.5 rounded text-[10px] font-bold shadow-xs">
                      Featured
                    </span>
                  )}
                </div>
              </div>

              {/* Details */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-fiyma-berry uppercase tracking-wider">
                      Sort #{c.sortOrder}
                    </span>
                    <span className="text-[11px] text-fiyma-espresso/60">
                      {c._count?.products || 0} catalog pieces
                    </span>
                  </div>

                  <h3 className="font-serif text-lg font-bold text-fiyma-espresso mb-1">
                    {c.name}
                  </h3>

                  {c.headline && (
                    <p className="text-xs font-medium text-fiyma-espresso/80 mb-2 italic">
                      "{c.headline}"
                    </p>
                  )}

                  <p className="text-xs text-fiyma-espresso/60 line-clamp-2 leading-relaxed">
                    {c.description || "No description provided."}
                  </p>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-fiyma-taupe/20">
                  <span className="font-mono text-[10px] text-fiyma-espresso/50">
                    /{c.slug}
                  </span>

                  <div className="flex items-center gap-2">
                    <a
                      href={`/gallery?collection=${c.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1"
                      title="View live lookbook in store"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => handleDeleteCollection(c.id, c.name)}
                      className="text-fiyma-espresso/50 hover:text-rose-600 p-1 cursor-pointer"
                      title="Delete collection"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Lookbook Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-fiyma-plum/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-fiyma-cream-light w-full max-w-xl rounded border border-fiyma-taupe/40 shadow-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-fiyma-taupe/30">
              <div>
                <h2 className="font-serif text-lg font-bold text-fiyma-espresso">
                  Create Lookbook Collection
                </h2>
                <p className="text-xs text-fiyma-espresso/60">
                  Publish a new seasonal or ceremonial collection with hero visuals.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleCreateCollection} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Collection Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Royal Splendor"
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="e.g. royal-splendor"
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Headline Tagline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Ceremonial Splendor & Heritage"
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Hero Image URL (Cloudinary / CDN asset)
                </label>
                <input
                  type="url"
                  value={heroImageUrl}
                  onChange={(e) => setHeroImageUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/... or /images/rust1.png"
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Sort Order Priority
                  </label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(parseInt(e.target.value, 10))}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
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
                    <option value="PUBLISHED">Published (Live)</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Exquisite, statement-making styles curated for grand celebrations..."
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="featured-check"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded text-fiyma-berry focus:ring-fiyma-berry"
                />
                <label
                  htmlFor="featured-check"
                  className="font-medium text-fiyma-espresso cursor-pointer"
                >
                  Feature this lookbook on the home page showcase
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-fiyma-taupe/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-fiyma-taupe/40 text-fiyma-espresso rounded cursor-pointer"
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
                      Publishing...
                    </>
                  ) : (
                    "Publish Collection"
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
