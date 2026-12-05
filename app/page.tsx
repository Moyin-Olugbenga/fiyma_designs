import Footer from "@/components/ui/footer";
import Navbar from "@/components/ui/navbar";
import Link from "next/link";
import Image from "next/image";
import { ShieldAlert } from "lucide-react";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const isUnauthorized = params?.error === "unauthorized";

  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex flex-col items-center">
      <div className="w-full bg-fiyma-cream shadow-2xl overflow-hidden my-0">
        <Navbar />

        {isUnauthorized && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-xs px-6 py-3 flex items-center shadow-xs">
            <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="font-semibold">Access Restricted:</span>
              <span>
                Administrative portal is reserved for staff and admins. Redirected to customer storefront.
              </span>
            </div>
          </div>
        )}

        {/* ================= HERO SECTION ================= */}
        <section className="relative w-full bg-fiyma-plum text-fiyma-cream px-6 md:px-16 py-16 md:py-20 flex flex-col md:flex-row items-center justify-between gap-10 overflow-hidden">
          <div className="max-w-xl z-10">
            <p className="text-xs uppercase tracking-[0.25em] text-fiyma-taupe mb-4">
              FIYMA DESIGNS
            </p>
            <h1 className="font-serif text-4xl md:text-6xl font-normal leading-tight mb-6">
              Elegance, in every expression.
            </h1>
            <p className="text-fiyma-cream/80 text-sm md:text-base leading-relaxed mb-8 max-w-md">
              From the moments that define your career to the celebrations that become your memories. Discover pieces made for every expression of you.
            </p>
            <Link
              href="/gallery"
              className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-sm tracking-wider px-6 py-3 rounded-none transition-all inline-flex items-center gap-2 shadow-md font-medium"
            >
              Discover the Collection →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full md:w-[480px] h-[420px] md:h-[500px] shrink-0">
            <div className="relative mt-6 md:mt-8 rounded-xl overflow-hidden shadow-xl aspect-[3/4]">
              <Image
                src="/images/rust1.png"
                alt="Editorial look"
                fill
                priority
                sizes="(max-width: 768px) 45vw, 240px"
                className="object-cover hover:scale-105 transition-transform duration-700"
              />
            </div>

            <div className="relative -mt-4 md:-mt-8 rounded-xl overflow-hidden shadow-xl aspect-[3/4]">
              <Image
                src="/images/aqua1.png"
                alt="Detail look"
                fill
                priority
                sizes="(max-width: 768px) 45vw, 240px"
                className="object-cover hover:scale-105 transition-transform duration-700"
              />
            </div>
          </div>
        </section>

        {/* ================= THE FIYMA QUEEN ================= */}
        <section className="px-6 md:px-16 py-16 grid grid-cols-1 md:grid-cols-2 gap-12 items-center border-b border-fiyma-taupe/20">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-fiyma-berry mb-2 font-semibold">
              THE FIYMA QUEEN
            </p>
            <h2 className="font-serif text-3xl md:text-4xl text-fiyma-espresso mb-6">
              Designed for every woman you are.
            </h2>
            <p className="text-fiyma-espresso/80 text-sm leading-relaxed mb-6">
              She leads, she celebrates, she lives. The Fiyma queen moves through every chapter of her life with grace, confidence and intention; and her wardrobe should do the same.
            </p>
            <Link
              href="/about"
              className="inline-flex items-center gap-1 text-sm font-semibold text-fiyma-espresso hover:text-fiyma-berry transition-colors"
            >
              Our Story →
            </Link>
          </div>

          <div className="relative w-full h-[320px] bg-fiyma-taupe/20 border border-fiyma-taupe/30 overflow-hidden">
            <Image
              src="/images/elegant_jean2.png"
              alt="The Fiyma Queen portrait"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover hover:scale-105 transition-transform duration-700"
            />
          </div>
        </section>

        {/* ================= THE THREE WORLDS OF FIYMA ================= */}
        <section className="px-6 md:px-16 py-16 border-b border-fiyma-taupe/20">
          <h2 className="font-serif text-3xl md:text-4xl text-fiyma-espresso mb-2">
            The Three Worlds of Fiyma
          </h2>
          <p className="text-xs uppercase tracking-[0.15em] text-fiyma-espresso/60 mb-12">
            One signature. Three expressions.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center">
              <div className="relative w-full h-80 bg-fiyma-taupe/20 border border-fiyma-taupe/30 mb-4 overflow-hidden">
                <Image
                  src="/images/brown_coorporate.png"
                  alt="Corporate collection look"
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>
              <h3 className="font-serif text-lg font-semibold mb-1">
                Corporate
              </h3>
              <p className="text-xs text-fiyma-espresso/70 mb-4">
                Executive poise tailored for leadership.
              </p>
              <Link
                href="/gallery?collection=corporate"
                className="text-xs font-bold uppercase tracking-wider text-fiyma-espresso hover:text-fiyma-berry transition-colors"
              >
                Explore Collection →
              </Link>
            </div>

            <div className="flex flex-col items-center">
              <div className="relative w-full h-80 bg-fiyma-taupe/20 border border-fiyma-taupe/30 mb-4 overflow-hidden">
                <Image
                  src="/images/rust1_cropped.png"
                  alt="Aso Ebi collection look"
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>
              <h3 className="font-serif text-lg font-semibold mb-1">Aso Ebi</h3>
              <p className="text-xs text-fiyma-espresso/70 mb-4">
                For moments worth remembering.
              </p>
              <Link
                href="/gallery?collection=aso-ebi"
                className="text-xs font-bold uppercase tracking-wider text-fiyma-espresso hover:text-fiyma-berry transition-colors"
              >
                Explore Collection →
              </Link>
            </div>

            <div className="flex flex-col items-center">
              <div className="relative w-full h-80 bg-fiyma-taupe/20 border border-fiyma-taupe/30 mb-4 overflow-hidden">
                <Image
                  src="/images/cream_casual.png"
                  alt="Casual luxury collection look"
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>
              <h3 className="font-serif text-lg font-semibold mb-1">Casual</h3>
              <p className="text-xs text-fiyma-espresso/70 mb-4">
                Beautifully effortless you.
              </p>
              <Link
                href="/gallery?collection=casual"
                className="text-xs font-bold uppercase tracking-wider text-fiyma-espresso hover:text-fiyma-berry transition-colors"
              >
                Explore Collection →
              </Link>
            </div>
          </div>
        </section>

        {/* ================= THE FIYMA EDIT ================= */}
        <section className="px-6 md:px-16 py-16 border-b border-fiyma-taupe/20">
          <h2 className="font-serif text-3xl md:text-4xl text-fiyma-espresso mb-2">
            The Fiyma Edit
          </h2>
          <p className="text-xs uppercase tracking-[0.15em] text-fiyma-espresso/60 mb-10">
            Curated pieces. Timeless results.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              {
                src: "/images/rust1.png",
                alt: "Rust Elegance Gown",
                title: "Rust Gown",
              },
              {
                src: "/images/pink_coorporate.png",
                alt: "Pink Corporate Dress",
                title: "Pink Dress",
              },
              {
                src: "/images/aqua1.png",
                alt: "Aqua Lace Portrait",
                title: "Aqua Lace",
              },
              {
                src: "/images/blue_coorporate.png",
                alt: "Blue Corporate gown",
                title: "Corporate Gown",
              },
              {
                src: "/images/mannequin1.png",
                alt: "Vibrant Ankara Ensemble",
                title: "Ensemble",
              },
            ].map((item, index) => (
              <Link
                key={index}
                href="/gallery"
                className="group relative h-72 bg-fiyma-taupe/20 border border-fiyma-taupe/30 rounded-xl overflow-hidden shadow-md flex items-center justify-center"
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 768px) 50vw, 20vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-fiyma-plum/85 via-fiyma-plum/30 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end">
                  <span className="text-fiyma-cream text-xs font-medium tracking-wide">
                    {item.title}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ================= THE ATELIER ================= */}
        <section className="px-6 md:px-16 py-16 grid grid-cols-1 md:grid-cols-2 gap-12 items-center border-b border-fiyma-taupe/20">
          <div className="relative w-full h-72 bg-fiyma-taupe/20 border border-fiyma-taupe/30 overflow-hidden">
            <Image
              src="/images/mannequin2.png"
              alt="Fiyma Atelier bespoke craftsmanship"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div>
            <h2 className="font-serif text-3xl md:text-4xl text-fiyma-espresso mb-2">
              The Atelier
            </h2>
            <p className="text-xs uppercase tracking-[0.15em] text-fiyma-berry mb-4 font-semibold">
              Exceptional fabrics. Masterful tailoring. Timeless results.
            </p>
            <p className="text-fiyma-espresso/80 text-sm leading-relaxed mb-6">
              Every piece begins with a vision and comes to life through a careful selection of ateliers, construction, and meticulous attention to detail.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1 text-sm font-semibold text-fiyma-espresso hover:text-fiyma-berry transition-colors"
            >
              Book a Bespoke Consultation →
            </Link>
          </div>
        </section>

        {/* ================= CLIENT QUOTE & CTA ================= */}
        <section className="px-6 md:px-16 py-20 text-center flex flex-col items-center border-b border-fiyma-taupe/20">
          <blockquote className="max-w-xl font-serif text-xl md:text-2xl text-fiyma-espresso italic mb-4">
            &ldquo;The fit, the fabric, the way I feel; this is beyond just clothing. It&apos;s an experience.&rdquo;
          </blockquote>
          <p className="text-xs uppercase tracking-widest text-fiyma-espresso/60 mb-10">
            ~ Client
          </p>

          <Link
            href="/gallery"
            className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-fiyma-espresso hover:text-fiyma-berry transition-colors"
          >
            Explore the Full Collection →
          </Link>
        </section>
        <Footer />
      </div>
    </div>
  );
}
