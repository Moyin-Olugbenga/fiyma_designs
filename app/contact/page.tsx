"use client";

import { useState, FormEvent, Suspense } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import Footer from "@/components/ui/footer";
import Navbar from "@/components/ui/navbar";
import {
  getWhatsAppConfig,
  getBusinessContactConfig,
  buildWhatsAppUrl,
} from "@/app/lib/config/business";
import { InquiryType } from "@/app/generated/prisma/enums";
import { Loader2, CheckCircle2, AlertCircle, MessageCircle } from "lucide-react";

function ContactContent() {
  const searchParams = useSearchParams();
  const requestedPiece = searchParams.get("piece");

  const whatsapp = getWhatsAppConfig();
  const contact = getBusinessContactConfig();
  const directWhatsappUrl = buildWhatsAppUrl(
    requestedPiece
      ? `Hello Fiyma Designs, I would like to enquire about "${requestedPiece}".`
      : "Hello Fiyma Designs, I have a bespoke / styling enquiry."
  );

  const [activeTab, setActiveTab] = useState<"general" | "bespoke">("bespoke");
  const [inquiryType, setInquiryType] = useState<InquiryType>(InquiryType.BESPOKE);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [occasion, setOccasion] = useState("");
  const [garmentCount, setGarmentCount] = useState("1");
  const [requestedDate, setRequestedDate] = useState("");
  const [budgetRange, setBudgetRange] = useState("");
  const [preferredMethod, setPreferredMethod] = useState("WhatsApp");
  const [message, setMessage] = useState(
    requestedPiece ? `Enquiring about bespoke pricing & tailoring for: ${requestedPiece}\n\n` : ""
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successRef, setSuccessRef] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleTabChange = (tab: "general" | "bespoke") => {
    setActiveTab(tab);
    setErrorMessage(null);
    setInquiryType(
      tab === "general" ? InquiryType.GENERAL : InquiryType.BESPOKE
    );
  };

  const parseBudget = (range: string) => {
    if (range === "100-250") return { budgetMin: 100000, budgetMax: 250000 };
    if (range === "250-500") return { budgetMin: 250000, budgetMax: 500000 };
    if (range === "500+") return { budgetMin: 500000, budgetMax: null };
    return { budgetMin: null, budgetMax: null };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessRef(null);
    setIsSubmitting(true);

    const { budgetMin, budgetMax } = parseBudget(budgetRange);
    const enrichedMessage = `${message.trim()}\n\n[Preferred contact method: ${preferredMethod}]`;

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab === "general" ? InquiryType.GENERAL : inquiryType,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          occasion: occasion || null,
          garmentCount:
            activeTab === "bespoke" ? parseInt(garmentCount, 10) || 1 : null,
          requestedDate: requestedDate || null,
          budgetMin,
          budgetMax,
          message: enrichedMessage,
          inspirationUrls: [],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(
          data.error || "Please check all required fields and try again."
        );
        return;
      }

      setSuccessRef(data.reference || "SUBMITTED");
      setName("");
      setEmail("");
      setPhone("");
      setOccasion("");
      setRequestedDate("");
      setBudgetRange("");
      setMessage("");
    } catch {
      setErrorMessage("Network error submitting your enquiry. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Hero Banner */}
      <section className="relative w-full bg-gradient-to-r from-fiyma-taupe/30 to-fiyma-berry/20 px-6 md:px-16 py-16 flex flex-col md:flex-row items-center justify-between border-b border-fiyma-taupe/20">
        <div className="max-w-xl z-10 mb-8 md:mb-0">
          <h1 className="font-serif text-4xl md:text-5xl font-normal leading-tight mb-4 text-fiyma-espresso">
            Let&apos;s stay in touch.
          </h1>
          <p className="text-fiyma-espresso/80 text-xs md:text-sm leading-relaxed max-w-md">
            Have a question, need styling advice or ready to discuss a bespoke creation? We&apos;d love to hear from you.
          </p>
        </div>

        <div className="relative w-full md:w-[40%] h-[260px] bg-fiyma-taupe/20 border border-fiyma-taupe/30 overflow-hidden">
          <Image
            src="/images/aqua1.png"
            alt="Fiyma Concierge"
            fill
            sizes="(max-width: 768px) 100vw, 40vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* Tabs & Main Content */}
      <section className="px-6 md:px-16 py-12">
        <div className="flex border-b border-fiyma-taupe/30 mb-10 max-w-xl">
          <button
            type="button"
            onClick={() => handleTabChange("general")}
            className={`pb-3 px-6 text-xs font-semibold tracking-wider transition-colors border-b-2 cursor-pointer ${
              activeTab === "general"
                ? "border-fiyma-berry text-fiyma-berry"
                : "border-transparent text-fiyma-espresso/60 hover:text-fiyma-espresso"
            }`}
          >
            General Enquiries
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("bespoke")}
            className={`pb-3 px-6 text-xs font-semibold tracking-wider transition-colors border-b-2 cursor-pointer ${
              activeTab === "bespoke"
                ? "border-fiyma-berry text-fiyma-berry"
                : "border-transparent text-fiyma-espresso/60 hover:text-fiyma-espresso"
            }`}
          >
            Bespoke / Bulk Order
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {/* Form Column */}
          <div className="md:col-span-2 bg-fiyma-cream-light border border-fiyma-taupe/30 p-8 shadow-xs">
            <h2 className="font-serif text-xl text-fiyma-espresso mb-1">
              {activeTab === "general"
                ? "General Concierge Enquiry"
                : "Bespoke & Group Orders"}
            </h2>
            <p className="text-xs text-fiyma-espresso/70 mb-6">
              Tell us about your request and we&apos;ll get back to you with a personalized response.
            </p>

            {successRef && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Enquiry Received (Ref: {successRef})
                  </p>
                  <p className="mt-1 text-emerald-800">
                    Thank you for reaching out. Our styling concierge will respond within 24–48 hours.
                  </p>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Adaeze Okafor"
                    className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    minLength={8}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                  />
                </div>
              </div>

              {activeTab === "bespoke" && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                        Enquiry Type
                      </label>
                      <select
                        value={inquiryType}
                        onChange={(e) =>
                          setInquiryType(e.target.value as InquiryType)
                        }
                        className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                      >
                        <option value={InquiryType.BESPOKE}>
                          Bespoke Tailoring
                        </option>
                        <option value={InquiryType.ASO_EBI_GROUP}>
                          Bridal / Aso Ebi Group
                        </option>
                        <option value={InquiryType.CORPORATE_BULK}>
                          Corporate Wardrobe / Bulk
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                        Occasion
                      </label>
                      <select
                        value={occasion}
                        onChange={(e) => setOccasion(e.target.value)}
                        className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                      >
                        <option value="">Select occasion (optional)</option>
                        <option value="Wedding">Wedding</option>
                        <option value="Corporate Gala">Corporate Gala</option>
                        <option value="Birthday / Celebration">
                          Birthday / Celebration
                        </option>
                        <option value="Executive Wardrobe">
                          Executive Wardrobe
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                        Estimated Garments
                      </label>
                      <select
                        value={garmentCount}
                        onChange={(e) => setGarmentCount(e.target.value)}
                        className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                      >
                        <option value="1">1 garment</option>
                        <option value="3">2 - 5 garments</option>
                        <option value="6">6+ garments (Group/Aso Ebi)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                        Target Event Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={requestedDate}
                        onChange={(e) => setRequestedDate(e.target.value)}
                        className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                        Budget Range (Optional)
                      </label>
                      <select
                        value={budgetRange}
                        onChange={(e) => setBudgetRange(e.target.value)}
                        className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                      >
                        <option value="">Select range</option>
                        <option value="100-250">₦100,000 - ₦250,000</option>
                        <option value="250-500">₦250,000 - ₦500,000</option>
                        <option value="500+">₦500,000+</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-fiyma-espresso mb-1">
                  Tell Us About Your Vision / Enquiry *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share fabric preferences, sizing requirements, colors, or questions (minimum 10 characters)..."
                  className="w-full bg-fiyma-cream border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-fiyma-espresso mb-2">
                  Preferred contact method
                </label>
                <div className="flex items-center gap-6 text-xs">
                  {["WhatsApp", "Email", "Phone"].map((method) => (
                    <label
                      key={method}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="contactMethod"
                        checked={preferredMethod === method}
                        onChange={() => setPreferredMethod(method)}
                        className="text-fiyma-berry focus:ring-fiyma-berry"
                      />
                      <span>{method}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs uppercase tracking-wider py-3.5 transition-all shadow-md mt-4 font-medium cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Enquiry...
                  </>
                ) : (
                  "Submit Enquiry →"
                )}
              </button>
            </form>
          </div>

          {/* Quick Contact Column */}
          <div className="space-y-6">
            <div className="bg-fiyma-cream-light border border-fiyma-taupe/30 p-6 shadow-xs">
              <h3 className="font-serif text-lg text-fiyma-espresso mb-6">
                Quick Contact
              </h3>

              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-3">
                  <span className="text-base text-fiyma-berry">💬</span>
                  <div>
                    <p className="text-fiyma-espresso/60 text-[10px] uppercase tracking-wider">
                      WhatsApp Concierge
                    </p>
                    {whatsapp.isConfigured && directWhatsappUrl ? (
                      <a
                        href={directWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-fiyma-berry hover:underline inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {whatsapp.displayNumber}
                      </a>
                    ) : (
                      <p className="text-fiyma-espresso/70">
                        Configure{" "}
                        <code className="text-[10px]">
                          NEXT_PUBLIC_FIYMA_WHATSAPP_NUMBER
                        </code>{" "}
                        to enable direct chat
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base text-fiyma-berry">📸</span>
                  <div>
                    <p className="text-fiyma-espresso/60 text-[10px] uppercase tracking-wider">
                      Instagram
                    </p>
                    <p className="font-medium text-fiyma-espresso">
                      {contact.instagramHandle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base text-fiyma-berry">✉️</span>
                  <div>
                    <p className="text-fiyma-espresso/60 text-[10px] uppercase tracking-wider">
                      Email
                    </p>
                    <a
                      href={`mailto:${contact.email}`}
                      className="font-medium text-fiyma-espresso hover:text-fiyma-berry"
                    >
                      {contact.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-fiyma-taupe/15 border border-fiyma-taupe/30 p-4 text-xs text-fiyma-espresso leading-relaxed">
              We typically respond within 24 hours. For urgent bespoke fittings or payment confirmations, please reach out via WhatsApp.
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex flex-col items-center">
      <div className="w-full bg-fiyma-cream overflow-hidden">
        <Navbar />
        <Suspense
          fallback={
            <div className="py-24 text-center text-xs text-fiyma-espresso/60">
              Loading concierge form...
            </div>
          }
        >
          <ContactContent />
        </Suspense>
        <Footer />
      </div>
    </div>
  );
}
