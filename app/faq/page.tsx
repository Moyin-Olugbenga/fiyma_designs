"use client";

import { useState } from "react";
import Link from "next/link";
import Footer from "@/components/ui/footer";
import Navbar from "@/components/ui/navbar";
import { getWhatsAppConfig, buildWhatsAppUrl } from "@/app/lib/config/business";

const faqs = [
  {
    q: "How long does it take to receive my order?",
    a: "Standard production and delivery typically take 7 to 14 business days depending on your location and custom requirements.",
  },
  {
    q: "Can I customise a design?",
    a: "Yes! You can customize colors, measurements, and design details via our Bespoke order option or by contacting our team.",
  },
  {
    q: "What if my size isn't available?",
    a: "We offer custom sizing options. Simply include your custom measurements in your order notes or reach out to us on WhatsApp.",
  },
  {
    q: "Do you offer returns or exchanges?",
    a: "Please review our returns policy for eligible items. Custom and bespoke tailored pieces are final sale.",
  },
  {
    q: "How do I care for my garments?",
    a: "We recommend professional dry cleaning for all structured wool, silk, and heavily embellished pieces to maintain fabric integrity.",
  },
  {
    q: "Do you ship internationally?",
    a: "Yes, we ship worldwide with expedited courier partners.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept direct bank transfers with instant order confirmation and verification via our official WhatsApp concierge.",
  },
];

const policies = [
  { title: "Shipping Policy", desc: "Delivery timelines and costs", icon: "📦" },
  { title: "Returns & Exchanges", desc: "Terms and conditions", icon: "🔄" },
  { title: "Privacy Policy", desc: "How we protect your information", icon: "🔒" },
  { title: "Terms of Service", desc: "Your use of our website", icon: "📄" },
];

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const whatsapp = getWhatsAppConfig();
  const whatsappUrl = buildWhatsAppUrl(
    "Hello Fiyma Designs, I have a question regarding an order or sizing."
  );

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex flex-col items-center">
      <div className="w-full bg-fiyma-cream overflow-hidden">
        <Navbar />

        <section className="px-6 md:px-16 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Frequently Asked Questions */}
          <div className="lg:col-span-7">
            <h1 className="font-serif text-3xl font-normal text-fiyma-espresso mb-1">
              Frequently Asked Questions
            </h1>
            <p className="text-xs text-fiyma-espresso/60 mb-8">
              Everything you need to know about your Fiyma experience.
            </p>

            <div className="space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`border transition-all overflow-hidden ${
                      isOpen
                        ? "bg-fiyma-cream-light border-fiyma-berry/40 shadow-xs"
                        : "bg-fiyma-cream-light/70 border-fiyma-taupe/30 hover:border-fiyma-taupe"
                    }`}
                  >
                    <button
                      onClick={() => toggleFaq(idx)}
                      className={`w-full flex justify-between items-center p-4 text-left text-xs font-semibold transition-colors cursor-pointer ${
                        isOpen
                          ? "text-fiyma-berry"
                          : "text-fiyma-espresso hover:text-fiyma-berry"
                      }`}
                    >
                      <span>{faq.q}</span>
                      <span className="text-base font-bold">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-xs text-fiyma-espresso/70 leading-relaxed border-t border-fiyma-taupe/20 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Policies & Help Card */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <h2 className="font-serif text-2xl font-normal text-fiyma-espresso mb-1">
                Policies
              </h2>
              <p className="text-xs text-fiyma-espresso/60 mb-6">
                Our commitment to your satisfaction.
              </p>

              <div className="space-y-3">
                {policies.map((pol, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 bg-fiyma-cream-light border border-fiyma-taupe/30 p-4 hover:border-fiyma-berry transition-colors cursor-pointer group"
                  >
                    <span className="text-lg">{pol.icon}</span>
                    <div>
                      <h3 className="text-xs font-semibold text-fiyma-espresso group-hover:text-fiyma-berry transition-colors">
                        {pol.title}
                      </h3>
                      <p className="text-[11px] text-fiyma-espresso/60">
                        {pol.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Still have questions banner */}
            <div className="bg-fiyma-plum text-fiyma-cream p-6 shadow-md border border-fiyma-taupe/20">
              <h3 className="font-serif text-lg font-semibold mb-1 text-fiyma-cream">
                Still have questions?
              </h3>
              <p className="text-xs text-fiyma-cream/70 mb-6">
                We&apos;re here to help.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs">
                  <p className="text-fiyma-taupe text-[10px] uppercase tracking-wider">
                    Chat with us on WhatsApp
                  </p>
                  {whatsapp.isConfigured && whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-fiyma-cream hover:text-fiyma-taupe underline"
                    >
                      {whatsapp.displayNumber}
                    </a>
                  ) : (
                    <p className="font-medium text-fiyma-cream/75 text-[11px]">
                      Available via Contact Concierge
                    </p>
                  )}
                </div>
                <Link
                  href="/contact"
                  className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs px-4 py-2.5 transition-colors font-medium tracking-wide shadow-xs"
                >
                  Contact Us →
                </Link>
              </div>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    </div>
  );
}
