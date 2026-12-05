import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart/cart-context";
import CartDrawer from "@/components/cart/cart-drawer";

export const metadata: Metadata = {
  title: "Fiyma Designs | Elegance in Every Expression",
  description:
    "Exquisite bespoke, corporate, and ceremonial fashion crafted for the modern queen.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-full flex flex-col bg-fiyma-cream text-fiyma-espresso antialiased">
        <CartProvider>
          {children}
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
