"use client";

import React, { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Landmark,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Truck,
  Store,
} from "lucide-react";
import { useCart } from "./cart-context";
import { FulfillmentMethod } from "@/app/generated/prisma/enums";
import { getDeliveryFeeNgn } from "@/app/lib/config/business";

export default function CartDrawer() {
  const {
    cart,
    itemCount,
    subtotal,
    isOpen,
    drawerStep,
    setDrawerStep,
    isPending,
    isCheckingOut,
    toast,
    closeCart,
    clearToast,
    updateQuantity,
    removeItem,
    checkout,
  } = useCart();

  const [email, setEmail] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfillmentMethod, setFulfillmentMethod] = useState<FulfillmentMethod>(
    FulfillmentMethod.DELIVERY
  );
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("Lagos");
  const [state, setState] = useState("Lagos");
  const [customerNotes, setCustomerNotes] = useState("");
  const [hasPrefilledUser, setHasPrefilledUser] = useState(false);

  const drawerRef = useRef<HTMLDivElement>(null);

  const deliveryFee =
    fulfillmentMethod === FulfillmentMethod.DELIVERY
      ? getDeliveryFeeNgn()
      : 0;
  const grandTotal = subtotal + deliveryFee;

  // Prefill contact fields for authenticated users when entering checkout step
  useEffect(() => {
    if (!isOpen || drawerStep !== "details" || hasPrefilledUser) return;

    let cancelled = false;
    async function prefillFromSession() {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const u = data?.user as
          | {
              firstName?: string | null;
              lastName?: string | null;
              email?: string | null;
              phone?: string | null;
            }
          | undefined;
        if (!u || cancelled) return;

        const fullName = `${u.firstName || ""} ${u.lastName || ""}`.trim();
        if (fullName) setCustomerName((prev) => prev || fullName);
        if (u.email) setEmail((prev) => prev || u.email || "");
        if (u.phone) setPhone((prev) => prev || u.phone || "");
        setHasPrefilledUser(true);
      } catch {
        // Ignore silent prefill error
      }
    }

    prefillFromSession();
    return () => {
      cancelled = true;
    };
  }, [isOpen, drawerStep, hasPrefilledUser]);

  // Close drawer on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        closeCart();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeCart]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleInitiateCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (drawerStep === "cart") {
      setDrawerStep("details");
      return;
    }

    await checkout({
      email: email.trim() || undefined,
      customerName: customerName.trim() || undefined,
      phone: phone.trim() || undefined,
      fulfillmentMethod,
      customerNotes: customerNotes.trim() || undefined,
      shippingAddressSnapshot:
        fulfillmentMethod === FulfillmentMethod.DELIVERY
          ? {
              recipientName: customerName.trim() || "Customer",
              phone: phone.trim() || "",
              line1: addressLine.trim(),
              city: city.trim(),
              state: state.trim(),
              country: "NG",
            }
          : undefined,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className="fixed inset-0 bg-fiyma-plum/60 backdrop-blur-[2px] transition-opacity duration-300 ease-out"
        aria-hidden="true"
      />

      {/* Slide-over Drawer Panel */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Bag"
        className="fixed inset-y-0 right-0 flex max-w-full pl-6 sm:pl-10"
      >
        <div className="w-screen max-w-md bg-fiyma-cream text-fiyma-espresso shadow-2xl flex flex-col border-l border-fiyma-taupe/30">
          {/* Header */}
          <div className="px-6 py-5 border-b border-fiyma-taupe/30 flex items-center justify-between bg-fiyma-cream-light">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-fiyma-berry" />
              <h2 className="font-serif text-lg tracking-wide font-medium text-fiyma-espresso">
                {drawerStep === "details" ? "Checkout Details" : "Shopping Bag"}
              </h2>
              {itemCount > 0 && (
                <span className="bg-fiyma-berry text-fiyma-cream text-[11px] font-bold px-2 py-0.5 rounded-full ml-1">
                  {itemCount}
                </span>
              )}
            </div>
            <button
              onClick={closeCart}
              aria-label="Close Shopping Bag"
              className="text-fiyma-espresso hover:text-fiyma-berry transition-colors p-1.5 rounded-full hover:bg-fiyma-taupe/20 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toast Notification Banner */}
          {toast && (
            <div
              className={`mx-6 mt-4 p-3 text-xs flex items-center justify-between border transition-all ${
                toast.type === "error"
                  ? "bg-rose-50 text-rose-800 border-rose-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              <div className="flex items-center gap-2">
                {toast.type === "error" ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{toast.message}</span>
              </div>
              <button
                onClick={clearToast}
                className="text-xs opacity-60 hover:opacity-100 ml-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {cart.items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
                <div className="w-16 h-16 rounded-full bg-fiyma-taupe/20 flex items-center justify-center text-fiyma-berry mb-4">
                  <ShoppingBag className="w-8 h-8 opacity-70" />
                </div>
                <h3 className="font-serif text-xl text-fiyma-espresso mb-2">
                  Your bag is empty
                </h3>
                <p className="text-xs text-fiyma-espresso/70 max-w-xs mb-8 leading-relaxed">
                  Discover refined pieces curated for every expression of your elegance and style.
                </p>
                <Link
                  href="/gallery"
                  onClick={closeCart}
                  className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs tracking-wider uppercase px-6 py-3 transition-all shadow-sm font-medium"
                >
                  Explore Collection →
                </Link>
              </div>
            ) : drawerStep === "cart" ? (
              /* Items List */
              <div className="divide-y divide-fiyma-taupe/20">
                {cart.items.map((item) => {
                  const variantAttrs = item.variant?.attributes as
                    | Record<string, unknown>
                    | undefined;
                  const sizeAttr =
                    typeof variantAttrs?.size === "string"
                      ? variantAttrs.size
                      : null;
                  const colorAttr =
                    typeof item.selectedOptions?.color === "string"
                      ? item.selectedOptions.color
                      : null;

                  return (
                    <div
                      key={item.id}
                      className="py-4 flex gap-4 items-start group"
                    >
                      {/* Thumbnail */}
                      <div className="w-20 h-24 bg-fiyma-taupe/20 border border-fiyma-taupe/30 shrink-0 relative overflow-hidden">
                        {item.product.primaryImageUrl ? (
                          <Image
                            src={item.product.primaryImageUrl}
                            alt={item.product.name}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-fiyma-taupe italic p-1 text-center">
                            {item.product.name.slice(0, 14)}
                          </div>
                        )}
                      </div>

                      {/* Details & Controls */}
                      <div className="flex-1 flex flex-col justify-between min-h-[96px]">
                        <div>
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-serif text-sm font-semibold text-fiyma-espresso leading-snug line-clamp-1">
                              {item.product.name}
                            </h4>
                            <button
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.product.name} from bag`}
                              className="text-fiyma-espresso/40 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Variant / Option Labels */}
                          <div className="text-[11px] text-fiyma-espresso/70 mt-0.5 space-x-2">
                            {item.variant && (
                              <span>
                                Size:{" "}
                                <strong className="text-fiyma-espresso">
                                  {sizeAttr || item.variant.name}
                                </strong>
                              </span>
                            )}
                            {colorAttr && (
                              <span>
                                · Color:{" "}
                                <strong className="text-fiyma-espresso">
                                  {colorAttr}
                                </strong>
                              </span>
                            )}
                          </div>

                          {item.notes && (
                            <p className="text-[10px] text-fiyma-berry italic mt-1 line-clamp-1">
                              Note: {item.notes}
                            </p>
                          )}
                        </div>

                        {/* Price and Optimistic Quantity Buttons */}
                        <div className="flex items-center justify-between mt-3 pt-2">
                          <div className="flex items-center border border-fiyma-taupe/40 bg-fiyma-cream-light">
                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              aria-label="Decrease quantity"
                              disabled={isPending}
                              className="w-7 h-7 flex items-center justify-center text-fiyma-espresso hover:bg-fiyma-taupe/20 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              aria-label="Increase quantity"
                              disabled={isPending}
                              className="w-7 h-7 flex items-center justify-center text-fiyma-espresso hover:bg-fiyma-taupe/20 transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="text-right">
                            <span className="text-xs font-bold text-fiyma-espresso">
                              ₦{item.totalPrice.toLocaleString()}
                            </span>
                            {item.quantity > 1 && (
                              <p className="text-[10px] text-fiyma-espresso/50">
                                ₦{item.unitPrice.toLocaleString()} each
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Checkout Details Form */
              <form
                id="checkout-details-form"
                onSubmit={handleInitiateCheckout}
                className="space-y-4 py-2"
              >
                <div className="flex items-center justify-between pb-2 border-b border-fiyma-taupe/20">
                  <h3 className="font-serif text-sm font-semibold">
                    Contact & Delivery Details
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDrawerStep("cart")}
                    className="text-xs text-fiyma-berry underline cursor-pointer"
                  >
                    ← Back to Bag
                  </button>
                </div>

                {/* Fulfillment Method Selector */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                    Fulfillment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setFulfillmentMethod(FulfillmentMethod.DELIVERY)
                      }
                      className={`p-2.5 border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        fulfillmentMethod === FulfillmentMethod.DELIVERY
                          ? "bg-fiyma-berry text-fiyma-cream border-fiyma-berry font-medium"
                          : "bg-fiyma-cream-light text-fiyma-espresso border-fiyma-taupe/40 hover:border-fiyma-berry"
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Delivery (+₦{getDeliveryFeeNgn().toLocaleString()})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFulfillmentMethod(FulfillmentMethod.PICKUP)
                      }
                      className={`p-2.5 border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        fulfillmentMethod === FulfillmentMethod.PICKUP
                          ? "bg-fiyma-berry text-fiyma-cream border-fiyma-berry font-medium"
                          : "bg-fiyma-cream-light text-fiyma-espresso border-fiyma-taupe/40 hover:border-fiyma-berry"
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>Atelier Pickup (Free)</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Queen Adebayo"
                    className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. adebayo@example.com"
                    className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
                    WhatsApp / Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +234 803 000 0000"
                    className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>

                {fulfillmentMethod === FulfillmentMethod.DELIVERY && (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
                        Delivery Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={addressLine}
                        onChange={(e) => setAddressLine(e.target.value)}
                        placeholder="Street address, apartment or suite"
                        className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
                          State *
                        </label>
                        <input
                          type="text"
                          required
                          value={state}
                          onChange={(e) => setState(e.target.value)}
                          className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Preferred delivery timeframe or styling note..."
                    className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>

                <div className="p-3 bg-fiyma-cream-light border border-fiyma-taupe/40 text-[11px] text-fiyma-espresso/80 leading-relaxed">
                  <strong>Payment Method:</strong> Direct Bank Transfer. Once you place your order, our bank account details and a WhatsApp confirmation link will appear immediately.
                </div>

                <button
                  type="submit"
                  disabled={isCheckingOut}
                  className="w-full mt-2 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider py-3.5 transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60 font-medium cursor-pointer"
                >
                  {isCheckingOut ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating Order...
                    </>
                  ) : (
                    <>
                      Place Order · ₦{grandTotal.toLocaleString()}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Footer & Checkout Action */}
          {cart.items.length > 0 && (
            <div className="p-6 border-t border-fiyma-taupe/30 bg-fiyma-cream-light space-y-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center text-fiyma-espresso/70">
                  <span>Subtotal</span>
                  <span className="font-semibold text-fiyma-espresso">
                    ₦{subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center text-fiyma-espresso/70">
                  <span>
                    {drawerStep === "details" &&
                    fulfillmentMethod === FulfillmentMethod.PICKUP
                      ? "Atelier Pickup"
                      : "Standard Delivery"}
                  </span>
                  <span className="font-medium text-fiyma-espresso">
                    {drawerStep === "details"
                      ? deliveryFee > 0
                        ? `₦${deliveryFee.toLocaleString()}`
                        : "Free"
                      : `₦${getDeliveryFeeNgn().toLocaleString()} (Free pickup)`}
                  </span>
                </div>
                <div className="h-[1px] bg-fiyma-taupe/20 my-2" />
                <div className="flex justify-between items-center text-sm font-serif font-bold text-fiyma-espresso">
                  <span>
                    {drawerStep === "details" ? "Total Due" : "Estimated Total"}
                  </span>
                  <span className="text-base text-fiyma-berry">
                    ₦
                    {(drawerStep === "details"
                      ? grandTotal
                      : subtotal
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              {drawerStep === "cart" ? (
                <button
                  type="button"
                  onClick={() => setDrawerStep("details")}
                  className="w-full bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider py-3.5 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer font-medium"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : null}

              {/* Security & Payment info */}
              <div className="flex items-center justify-center gap-2 text-[10px] text-fiyma-espresso/60 pt-1">
                <Landmark className="w-3.5 h-3.5 text-fiyma-berry" />
                <span>Direct Bank Transfer · WhatsApp Order Verification</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
