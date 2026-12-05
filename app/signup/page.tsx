"use client";

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart/cart-context';
import { Crown } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();
  const { refreshCart } = useCart();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form state fields mapped to backend/schema expectations
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    acceptTerms: false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.acceptTerms) {
      setErrorMessage('You must agree to the Terms & Conditions and Privacy Policy.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      await refreshCart();
      router.push('/'); 
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-fiyma-cream text-fiyma-espresso flex items-center justify-center p-4 md:p-8">
      {/* Main Container Card */}
      <div className="w-full max-w-5xl bg-fiyma-cream shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-fiyma-taupe/30">
        
        {/* Left Side: Brand Visual Panel */}
        <div className="lg:col-span-6 relative bg-fiyma-plum text-fiyma-cream p-8 md:p-12 flex flex-col justify-between overflow-hidden">
          {/* Logo */}
          <div className="flex items-center gap-2 z-10">
            <Crown className="h-5 w-5 stroke-[1.75] text-fiyma-cream" aria-hidden="true" />
            <span className="font-serif tracking-widest text-lg font-bold text-fiyma-cream">FIYMA</span>
          </div>

          {/* Background Image */}
          <div className="absolute inset-0 z-0">
            <Image 
              src="/images/rust1.png"
              alt="Fiyma Editorial Look" 
              fill 
              className="object-cover opacity-40 mix-blend-overlay"
              priority
            />
          </div>

          {/* Content Overlay */}
          <div className="relative z-10 mt-32 md:mt-48">
            <h1 className="font-serif text-3xl md:text-5xl font-normal leading-tight mb-4 text-fiyma-cream">
              More than fashion.<br />It&apos;s a lifestyle.
            </h1>
            <p className="text-fiyma-cream/80 text-xs md:text-sm leading-relaxed max-w-sm">
              Create an account to enjoy a seamless shopping experience, track custom tailoring, and receive invitations to seasonal lookbooks.
            </p>
          </div>
        </div>

        {/* Right Side: Sign Up Form */}
        <div className="lg:col-span-6 p-8 md:p-12 flex flex-col justify-center bg-fiyma-cream">
          <div className="flex justify-end mb-4">
            <Link href="/" className="text-xs text-fiyma-espresso/70 hover:text-fiyma-berry transition-colors">
              ← Back to Home
            </Link>
          </div>

          <div className="mb-6">
            <h2 className="font-serif text-3xl text-fiyma-espresso mb-1">Create Your Account</h2>
            <p className="text-xs text-fiyma-espresso/70">
              Join the Fiyma community.
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-300 text-rose-800 text-xs rounded">
              {errorMessage}
            </div>
          )}

          <form className="space-y-3.5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-fiyma-espresso/80 mb-1">First name</label>
                <input 
                  type="text" 
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  placeholder="Adaeze" 
                  className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-fiyma-espresso/80 mb-1">Last name</label>
                <input 
                  type="text" 
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  placeholder="Okafor" 
                  className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs px-3 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-fiyma-espresso/80 mb-1">Email address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-fiyma-espresso/50">✉️</span>
                <input 
                  type="email" 
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="you@domain.com" 
                  className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs pl-9 pr-4 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-fiyma-espresso/80 mb-1">Phone number</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-fiyma-espresso/50">📞</span>
                <input 
                  type="tel" 
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+234 801 234 5678" 
                  className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs pl-9 pr-4 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-fiyma-espresso/80 mb-1">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-xs text-fiyma-espresso/50">🔒</span>
                <input 
                  type={showPassword ? "text" : "password"} 
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="Minimum 8 characters" 
                  className="w-full bg-fiyma-cream-light border border-fiyma-taupe/40 text-xs pl-9 pr-10 py-2.5 text-fiyma-espresso placeholder-fiyma-espresso/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry"
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-fiyma-espresso/60 hover:text-fiyma-berry"
                >
                  👁️
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs py-1">
              <input 
                type="checkbox" 
                id="terms" 
                name="acceptTerms"
                checked={formData.acceptTerms}
                onChange={handleChange}
                className="rounded border-fiyma-taupe text-fiyma-berry focus:ring-fiyma-berry" 
              />
              <label htmlFor="terms" className="text-fiyma-espresso/80 text-[11px]">
                I agree to the <Link href="/faq" className="text-fiyma-berry underline">Terms & Conditions</Link> and <Link href="/faq" className="text-fiyma-berry underline">Privacy Policy</Link>
              </label>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-fiyma-berry hover:bg-fiyma-berry-hover disabled:opacity-50 text-fiyma-cream text-xs uppercase tracking-wider py-3.5 transition-all shadow-md mt-2 font-medium"
            >
              {loading ? 'Creating Account...' : 'Create Account →'}
            </button>
          </form>

          <div className="text-center text-xs text-fiyma-espresso/70 mt-6">
            Already have an account? <Link href="/signin" className="text-fiyma-berry font-semibold underline hover:text-fiyma-espresso">Sign in</Link>
          </div>

        </div>

      </div>
    </div>
  );
}
