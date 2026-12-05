"use client";

import React, { useState } from "react";
import {
  Landmark,
  Copy,
  Check,
  MessageCircle,
  AlertTriangle,
  Info,
  ClipboardCheck,
} from "lucide-react";
import {
  getBankTransferConfig,
  getWhatsAppConfig,
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
  WhatsAppOrderSummaryInput,
} from "@/app/lib/config/business";

interface BankTransferCardProps {
  orderSummary: WhatsAppOrderSummaryInput;
}

export default function BankTransferCard({
  orderSummary,
}: BankTransferCardProps) {
  const bank = getBankTransferConfig();
  const whatsapp = getWhatsAppConfig();

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const whatsappMessage = buildOrderWhatsAppMessage(orderSummary);
  const whatsappUrl = buildWhatsAppUrl(whatsappMessage);

  const handleCopy = async (field: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2500);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  };

  const currencySymbol = orderSummary.currency === "USD" ? "$" : "₦";
  const formattedTotal = `${currencySymbol}${Number(
    orderSummary.grandTotal || 0
  ).toLocaleString()}`;

  return (
    <div className="space-y-6 text-left">
      {/* Bank Account Details Box */}
      <div className="bg-fiyma-cream-light border border-fiyma-taupe/40 p-6 md:p-8 shadow-sm space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-fiyma-taupe/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-fiyma-berry/10 border border-fiyma-berry/20 flex items-center justify-center text-fiyma-berry shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-fiyma-berry font-bold">
                Step 1 · Manual Bank Transfer
              </p>
              <h2 className="font-serif text-lg md:text-xl font-semibold text-fiyma-espresso">
                Fiyma Designs Bank Account Details
              </h2>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-[10px] uppercase tracking-wider text-fiyma-espresso/60">
              Amount Due
            </p>
            <p className="font-serif text-lg font-bold text-fiyma-berry">
              {formattedTotal}
            </p>
          </div>
        </div>

        {bank.isConfigured ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-fiyma-cream border border-fiyma-taupe/30">
              <p className="text-[10px] uppercase tracking-wider text-fiyma-espresso/60 mb-1">
                Bank Name
              </p>
              <p className="font-serif text-sm font-semibold text-fiyma-espresso">
                {bank.bankName}
              </p>
            </div>

            <div className="p-3.5 bg-fiyma-cream border border-fiyma-taupe/30">
              <p className="text-[10px] uppercase tracking-wider text-fiyma-espresso/60 mb-1">
                Account Name
              </p>
              <p className="font-serif text-sm font-semibold text-fiyma-espresso">
                {bank.accountName}
              </p>
            </div>

            <div className="sm:col-span-2 p-4 bg-fiyma-cream border border-fiyma-berry/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-fiyma-espresso/60 mb-1">
                  Account Number
                </p>
                <p className="font-mono text-xl font-bold tracking-wider text-fiyma-espresso">
                  {bank.accountNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy("accountNumber", bank.accountNumber)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer shadow-xs"
              >
                {copiedField === "accountNumber" ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Account Number
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <p className="font-semibold">
                Bank account details are awaiting store configuration.
              </p>
              <p className="text-amber-800/90">
                To display your live bank transfer account here, set{" "}
                <code className="font-mono bg-amber-100 px-1 py-0.5">
                  NEXT_PUBLIC_FIYMA_BANK_NAME
                </code>
                ,{" "}
                <code className="font-mono bg-amber-100 px-1 py-0.5">
                  NEXT_PUBLIC_FIYMA_BANK_ACCOUNT_NUMBER
                </code>
                , and{" "}
                <code className="font-mono bg-amber-100 px-1 py-0.5">
                  NEXT_PUBLIC_FIYMA_BANK_ACCOUNT_NAME
                </code>{" "}
                in your environment configuration. Your order #{orderSummary.orderNumber} has been saved safely.
              </p>
            </div>
          </div>
        )}

        {/* Transfer Narration & Instructions */}
        <div className="p-4 bg-fiyma-cream border border-fiyma-taupe/30 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-fiyma-taupe/20">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-fiyma-espresso/60">
                Transfer Narration / Reference
              </p>
              <p className="font-mono font-bold text-fiyma-berry text-sm">
                {orderSummary.orderNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("orderNumber", orderSummary.orderNumber)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-fiyma-cream-light hover:bg-fiyma-taupe/20 border border-fiyma-taupe/40 text-fiyma-espresso text-[11px] font-medium transition-colors cursor-pointer w-fit"
            >
              {copiedField === "orderNumber" ? (
                <>
                  <Check className="w-3 h-3 text-emerald-700" />
                  Reference Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  Copy Reference
                </>
              )}
            </button>
          </div>

          <div className="space-y-1.5 text-fiyma-espresso/80 leading-relaxed">
            <p className="font-semibold text-fiyma-espresso flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-fiyma-berry shrink-0" />
              Transfer Instructions:
            </p>
            <ol className="list-decimal list-inside space-y-1 pl-1 text-[11px]">
              <li>
                Transfer the exact total of <strong>{formattedTotal}</strong> to the Fiyma Designs account above.
              </li>
              <li>
                Include your Order Number (<strong>{orderSummary.orderNumber}</strong>) in your bank transfer narration/remark.
              </li>
              <li>
                Once your transfer is complete, click{" "}
                <strong>&ldquo;Message Fiyma Designs on WhatsApp&rdquo;</strong> below to share your payment screenshot for instant verification.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Step 2: WhatsApp Post-Payment Handoff */}
      <div className="bg-fiyma-plum text-fiyma-cream border border-fiyma-taupe/30 p-6 md:p-8 shadow-md space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded bg-fiyma-berry flex items-center justify-center text-fiyma-cream shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-fiyma-taupe font-bold">
              Step 2 · Confirm Payment & Begin Tailoring
            </p>
            <h3 className="font-serif text-lg md:text-xl font-semibold text-fiyma-cream">
              Connect With Fiyma Designs on WhatsApp
            </h3>
            <p className="text-xs text-fiyma-cream/80 mt-1 leading-relaxed">
              Tap the button below after making your transfer. It opens a pre-filled WhatsApp chat with your order summary so our concierge can verify payment and start your piece immediately.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider px-6 py-4 transition-all shadow-md inline-flex items-center justify-center gap-2 font-semibold text-center"
            >
              <MessageCircle className="w-4 h-4" />
              Message Fiyma Designs on WhatsApp
            </a>
          ) : (
            <div className="flex-1 p-3.5 bg-fiyma-plum-light border border-fiyma-taupe/30 text-xs text-fiyma-cream/85">
              <p className="font-semibold text-fiyma-cream">
                WhatsApp number not yet configured
              </p>
              <p className="text-[11px] text-fiyma-cream/70 mt-0.5">
                Set{" "}
                <code className="font-mono text-fiyma-taupe">
                  NEXT_PUBLIC_FIYMA_WHATSAPP_NUMBER
                </code>{" "}
                in your environment to enable the direct WhatsApp launch link.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => handleCopy("whatsappMessage", whatsappMessage)}
            className="px-5 py-3.5 bg-fiyma-cream/10 hover:bg-fiyma-cream/20 border border-fiyma-taupe/40 text-fiyma-cream text-xs uppercase tracking-wider font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {copiedField === "whatsappMessage" ? (
              <>
                <ClipboardCheck className="w-4 h-4 text-emerald-300" />
                Summary Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Order Summary
              </>
            )}
          </button>
        </div>

        {whatsapp.isConfigured && (
          <p className="text-[11px] text-fiyma-taupe/90">
            Official Concierge WhatsApp: <strong>{whatsapp.displayNumber}</strong>
          </p>
        )}
      </div>
    </div>
  );
}
