import React from "react";
import Link from "next/link";
import Navbar from "@/components/ui/navbar";
import Footer from "@/components/ui/footer";
import BankTransferCard from "@/components/checkout/bank-transfer-card";
import { CheckCircle2, ShoppingBag, ArrowRight, AlertCircle } from "lucide-react";
import { prisma } from "@/app/lib/prisma";

interface ConfirmationPageProps {
  searchParams: Promise<{ order?: string }>;
}

interface ConfirmationOrderItem {
  id: string;
  productName: string;
  quantity: number;
  lineTotal: number;
  variantName?: string | null;
}

export default async function CheckoutConfirmationPage({
  searchParams,
}: ConfirmationPageProps) {
  const { order: orderNumber } = await searchParams;

  let orderRecord: {
    orderNumber: string;
    customerName: string;
    status: string;
    paymentStatus: string;
    currency: string;
    subtotal: number;
    shippingTotal: number;
    grandTotal: number;
    fulfillmentMethod: string;
    items: ConfirmationOrderItem[];
  } | null = null;

  if (orderNumber) {
    try {
      const dbOrder = await prisma.order.findUnique({
        where: { orderNumber },
        select: {
          orderNumber: true,
          customerName: true,
          status: true,
          paymentStatus: true,
          currency: true,
          subtotal: true,
          shippingTotal: true,
          grandTotal: true,
          fulfillmentMethod: true,
          items: {
            select: {
              id: true,
              productName: true,
              quantity: true,
              lineTotal: true,
              variantSnapshot: true,
            },
          },
        },
      });

      if (dbOrder) {
        orderRecord = {
          orderNumber: dbOrder.orderNumber,
          customerName: dbOrder.customerName,
          status: dbOrder.status,
          paymentStatus: dbOrder.paymentStatus,
          currency: dbOrder.currency,
          subtotal: Number(dbOrder.subtotal || 0),
          shippingTotal: Number(dbOrder.shippingTotal || 0),
          grandTotal: Number(dbOrder.grandTotal || 0),
          fulfillmentMethod: dbOrder.fulfillmentMethod,
          items: dbOrder.items.map((item) => {
            const snapshot = item.variantSnapshot as { name?: string } | null;
            return {
              id: item.id,
              productName: item.productName,
              quantity: item.quantity,
              lineTotal: Number(item.lineTotal || 0),
              variantName: snapshot?.name || null,
            };
          }),
        };
      }
    } catch (err) {
      console.warn("Order confirmation fetch error:", err);
    }
  }

  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex flex-col items-center">
      <div className="w-full bg-fiyma-cream overflow-hidden">
        <Navbar />

        <main className="max-w-3xl mx-auto px-6 py-12 md:py-16">
          {!orderRecord ? (
            <div className="bg-fiyma-cream-light border border-fiyma-taupe/40 p-8 md:p-12 text-center shadow-sm space-y-5">
              <div className="w-16 h-16 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center mx-auto text-amber-700">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h1 className="font-serif text-2xl md:text-3xl text-fiyma-espresso">
                Order Reference Not Found
              </h1>
              <p className="text-xs md:text-sm text-fiyma-espresso/70 max-w-md mx-auto leading-relaxed">
                We could not locate an order matching that reference. Please check your link or browse our latest collection.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                <Link
                  href="/gallery"
                  className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider px-6 py-3 transition-all font-medium inline-flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Explore Gallery
                </Link>
                <Link
                  href="/contact"
                  className="bg-fiyma-cream hover:bg-fiyma-cream-light text-fiyma-espresso border border-fiyma-taupe/40 text-xs uppercase tracking-wider px-6 py-3 transition-all font-medium inline-flex items-center justify-center gap-2"
                >
                  Contact Concierge
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Header Confirmation */}
              <div className="text-center">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 text-emerald-700 shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <p className="text-xs uppercase tracking-widest text-fiyma-berry font-semibold mb-2">
                  Order Reserved · Awaiting Bank Transfer
                </p>

                <h1 className="font-serif text-3xl md:text-5xl font-normal text-fiyma-espresso mb-3">
                  Thank you, {orderRecord.customerName.split(" ")[0]}
                </h1>

                <p className="text-xs md:text-sm text-fiyma-espresso/75 max-w-xl mx-auto leading-relaxed">
                  Your order has been created and reserved. Complete your bank transfer using the details below and notify us on WhatsApp to confirm payment.
                </p>
              </div>

              {/* Manual Bank Transfer + WhatsApp Handoff */}
              <BankTransferCard
                orderSummary={{
                  orderNumber: orderRecord.orderNumber,
                  customerName: orderRecord.customerName,
                  grandTotal: orderRecord.grandTotal,
                  currency: orderRecord.currency,
                  fulfillmentMethod: orderRecord.fulfillmentMethod,
                  items: orderRecord.items.map((it) => ({
                    productName: it.productName,
                    quantity: it.quantity,
                    variantName: it.variantName,
                  })),
                }}
              />

              {/* Order Breakdown Card */}
              <div className="bg-fiyma-cream-light border border-fiyma-taupe/40 p-6 md:p-8 text-left shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row justify-between pb-4 border-b border-fiyma-taupe/20 gap-2">
                  <div>
                    <p className="text-[11px] text-fiyma-espresso/60 uppercase tracking-wider">
                      Order Number
                    </p>
                    <p className="font-serif text-base font-bold text-fiyma-espresso">
                      {orderRecord.orderNumber}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-[11px] text-fiyma-espresso/60 uppercase tracking-wider">
                      Order & Payment Status
                    </p>
                    <span className="inline-block bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-0.5 rounded font-medium mt-0.5">
                      {orderRecord.status.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>

                {orderRecord.items.length > 0 && (
                  <div className="py-2 divide-y divide-fiyma-taupe/10">
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2">
                      Items Summary
                    </p>
                    {orderRecord.items.map((item) => (
                      <div
                        key={item.id}
                        className="py-2.5 flex justify-between items-center text-xs"
                      >
                        <span>
                          {item.productName}
                          {item.variantName ? ` (${item.variantName})` : ""} ×{" "}
                          {item.quantity}
                        </span>
                        <span className="font-semibold">
                          ₦{item.lineTotal.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-fiyma-taupe/20 space-y-1.5 text-xs">
                  <div className="flex justify-between text-fiyma-espresso/70">
                    <span>Subtotal</span>
                    <span>₦{orderRecord.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-fiyma-espresso/70">
                    <span>
                      {orderRecord.fulfillmentMethod === "PICKUP"
                        ? "Atelier Pickup"
                        : "Delivery Shipping"}
                    </span>
                    <span>
                      {orderRecord.shippingTotal > 0
                        ? `₦${orderRecord.shippingTotal.toLocaleString()}`
                        : "Free"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm pt-2 border-t border-fiyma-taupe/20">
                    <span className="font-serif font-bold">Total Amount</span>
                    <span className="font-serif font-bold text-base text-fiyma-berry">
                      ₦{orderRecord.grandTotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Navigation Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <Link
                  href="/gallery"
                  className="w-full sm:w-auto bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider px-8 py-3.5 transition-all shadow-md inline-flex items-center justify-center gap-2 font-medium"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Continue Shopping
                </Link>
                <Link
                  href="/"
                  className="w-full sm:w-auto bg-fiyma-cream-light hover:bg-fiyma-cream text-fiyma-espresso border border-fiyma-taupe/40 text-xs uppercase tracking-wider px-8 py-3.5 transition-all inline-flex items-center justify-center gap-2 font-medium"
                >
                  Return Home
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </main>

        <Footer />
      </div>
    </div>
  );
}
