import Link from "next/link";
import NewsletterForm from "./newsletter-form";
import { getBusinessContactConfig } from "@/app/lib/config/business";

export default function Footer() {
  const contact = getBusinessContactConfig();

  return (
    <footer className="bg-fiyma-plum text-fiyma-cream px-6 md:px-16 py-16 border-t border-fiyma-taupe/20">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-fiyma-cream/10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="font-serif tracking-widest text-lg font-bold text-fiyma-cream">
                FIYMA
              </span>
            </div>
            <p className="text-xs text-fiyma-cream/70 leading-relaxed max-w-xs">
              Elegance, in every expression. Curated bespoke tailoring and luxury fashion for the modern queen.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-fiyma-taupe mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-fiyma-cream/80">
              <li>
                <Link href="/" className="hover:text-fiyma-berry transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-fiyma-berry transition-colors">
                  Gallery
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-fiyma-berry transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-fiyma-berry transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-fiyma-berry transition-colors">
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-fiyma-taupe mb-4">
              Collections
            </h4>
            <ul className="space-y-2 text-xs text-fiyma-cream/80">
              <li>
                <Link
                  href="/gallery?collection=corporate"
                  className="hover:text-fiyma-berry transition-colors"
                >
                  Corporate Line
                </Link>
              </li>
              <li>
                <Link
                  href="/gallery?collection=aso-ebi"
                  className="hover:text-fiyma-berry transition-colors"
                >
                  Aso Ebi &amp; Ceremonial
                </Link>
              </li>
              <li>
                <Link
                  href="/gallery?collection=casual"
                  className="hover:text-fiyma-berry transition-colors"
                >
                  Casual Luxury
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-fiyma-taupe mb-4">
              Get in Touch
            </h4>
            <p className="text-xs text-fiyma-cream/80 mb-2">
              {contact.atelierAddress}
            </p>
            <p className="text-xs text-fiyma-cream/80 mb-4">{contact.email}</p>
            <NewsletterForm />
          </div>
        </div>

        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-fiyma-cream/50 gap-4">
          <p>© {new Date().getFullYear()} Fiyma Designs. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="/faq" className="hover:text-fiyma-berry transition-colors">
              Privacy Policy
            </Link>
            <Link href="/faq" className="hover:text-fiyma-berry transition-colors">
              Terms of Service
            </Link>
            <Link href="/faq" className="hover:text-fiyma-berry transition-colors">
              Shipping &amp; Delivery
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
