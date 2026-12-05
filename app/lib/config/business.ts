/**
 * Centralized business contact, bank transfer, and WhatsApp handoff configuration.
 *
 * Configure real business values in `.env` / deployment environment variables.
 * Never hardcode invented bank account numbers or phone numbers.
 */

export interface BankTransferConfig {
  bankName: string;
  accountNumber: string;
  accountName: string;
  isConfigured: boolean;
}

export interface WhatsAppConfig {
  /** Digits-only E.164 number without '+' for https://wa.me/<number> links */
  number: string;
  /** Human-readable formatted number for UI display */
  displayNumber: string;
  isConfigured: boolean;
}

export interface BusinessContactConfig {
  email: string;
  instagramHandle: string;
  atelierAddress: string;
}

export interface WhatsAppOrderSummaryInput {
  orderNumber: string;
  customerName?: string | null;
  grandTotal: number;
  currency?: string;
  fulfillmentMethod?: string | null;
  items?: Array<{
    productName: string;
    quantity: number;
    variantName?: string | null;
  }>;
}

function cleanEnvValue(value: string | undefined): string {
  return (value || "").trim();
}

/**
 * Normalizes a WhatsApp phone number to digits-only for wa.me URLs.
 * Converts local Nigerian numbers starting with '0' (e.g. 080...) to '23480...'.
 */
export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export function getBankTransferConfig(): BankTransferConfig {
  const bankName = cleanEnvValue(process.env.NEXT_PUBLIC_FIYMA_BANK_NAME);
  const accountNumber = cleanEnvValue(
    process.env.NEXT_PUBLIC_FIYMA_BANK_ACCOUNT_NUMBER
  );
  const accountName = cleanEnvValue(
    process.env.NEXT_PUBLIC_FIYMA_BANK_ACCOUNT_NAME
  );

  return {
    bankName,
    accountNumber,
    accountName,
    isConfigured: Boolean(bankName && accountNumber && accountName),
  };
}

export function getWhatsAppConfig(): WhatsAppConfig {
  const raw = cleanEnvValue(process.env.NEXT_PUBLIC_FIYMA_WHATSAPP_NUMBER);
  const digits = normalizeWhatsAppDigits(raw);

  return {
    number: digits,
    displayNumber: raw,
    isConfigured: digits.length >= 10,
  };
}

export function getDeliveryFeeNgn(): number {
  const raw = Number(
    process.env.NEXT_PUBLIC_FIYMA_DELIVERY_FEE_NGN ||
      process.env.FIYMA_DELIVERY_FEE_NGN ||
      5000
  );
  return Number.isFinite(raw) && raw >= 0 ? raw : 5000;
}

export function getBusinessContactConfig(): BusinessContactConfig {
  return {
    email:
      cleanEnvValue(process.env.NEXT_PUBLIC_FIYMA_CONTACT_EMAIL) ||
      "concierge@fiymadesigns.com",
    instagramHandle:
      cleanEnvValue(process.env.NEXT_PUBLIC_FIYMA_INSTAGRAM_HANDLE) ||
      "@fiyma.designs",
    atelierAddress:
      cleanEnvValue(process.env.NEXT_PUBLIC_FIYMA_ATELIER_ADDRESS) ||
      "Lekki Phase 1, Lagos, Nigeria",
  };
}

export function buildOrderWhatsAppMessage(
  input: WhatsAppOrderSummaryInput
): string {
  const currencySymbol = input.currency === "USD" ? "$" : "₦";
  const formattedTotal = `${currencySymbol}${Number(
    input.grandTotal || 0
  ).toLocaleString()}`;

  const lines: string[] = [
    "Hello Fiyma Designs,",
    "",
    `I have placed an order and initiated my bank transfer.`,
    `• Order Number: ${input.orderNumber}`,
  ];

  if (input.customerName) {
    lines.push(`• Customer: ${input.customerName}`);
  }

  lines.push(`• Amount Paid: ${formattedTotal}`);

  if (input.fulfillmentMethod) {
    lines.push(
      `• Fulfillment: ${
        input.fulfillmentMethod === "PICKUP"
          ? "Atelier Pickup"
          : "Doorstep Delivery"
      }`
    );
  }

  if (input.items && input.items.length > 0) {
    lines.push("");
    lines.push("Order Items:");
    for (const item of input.items) {
      const variantSuffix = item.variantName ? ` (${item.variantName})` : "";
      lines.push(`- ${item.productName}${variantSuffix} x ${item.quantity}`);
    }
  }

  lines.push("");
  lines.push(
    "I am attaching my bank transfer receipt for payment verification. Please confirm receipt so production/dispatch can begin."
  );

  return lines.join("\n");
}

/**
 * Builds a pre-filled https://wa.me/<number>?text=... URL.
 * Returns null when NEXT_PUBLIC_FIYMA_WHATSAPP_NUMBER is not configured.
 */
export function buildWhatsAppUrl(message: string): string | null {
  const { number, isConfigured } = getWhatsAppConfig();
  if (!isConfigured) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
