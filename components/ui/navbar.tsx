"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart/cart-context';
import { Search, ShoppingBag } from 'lucide-react';

interface User {
  firstName: string;
  email: string;
}

export default function Navbar() {
  const router = useRouter();
  const { itemCount, openCart } = useCart();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Fetch current user session state on mount
  useEffect(() => {
    async function checkUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    checkUser();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setIsMobileMenuOpen(false);
      router.push('/');
      router.refresh();
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  return (
    <header className="w-full border-b border-fiyma-taupe/30 bg-fiyma-cream py-4 relative z-40">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-6 md:px-16">
        
        {/* Logo */}
        <div className="flex items-center">
          <Link href="/" className="block relative">
            <Image 
              src="/logo.jpg" 
              alt="Fiyma Designs Logo" 
              width={250} 
              height={100} 
              className="h-10 w-auto object-contain"
              priority
            />
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm tracking-wide font-medium text-fiyma-espresso">
          <Link href="/" className="hover:text-fiyma-berry transition-colors">Home</Link>
          <Link href="/gallery" className="hover:text-fiyma-berry transition-colors">Gallery</Link>
          <Link href="/about" className="hover:text-fiyma-berry transition-colors">About</Link>
          <Link href="/contact" className="hover:text-fiyma-berry transition-colors">Contact</Link>
          <Link href="/faq" className="hover:text-fiyma-berry transition-colors">FAQs</Link>
        </nav>

        {/* Desktop Right Side (Cart, Search, Auth) */}
        <div className="hidden md:flex items-center gap-5 text-fiyma-espresso">
          <Link href="/gallery" aria-label="Search Collection" className="hover:text-fiyma-berry text-base transition-colors">
            <Search className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
          </Link>

          {/* Desktop Cart Drawer Trigger */}
          <button
            type="button"
            onClick={openCart}
            aria-label={`Shopping bag with ${itemCount} items`}
            className="relative hover:text-fiyma-berry flex items-center cursor-pointer transition-colors p-1"
          >
            <ShoppingBag className="h-4 w-4 stroke-[1.75]" aria-hidden="true" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-fiyma-berry text-fiyma-cream text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-sm animate-in zoom-in-75">
                {itemCount}
              </span>
            )}
          </button>

          <div className="h-4 w-[1px] bg-fiyma-taupe/40 mx-1" />

          {!loading && (
            <>
              {user ? (
                <div className="flex items-center gap-4">
                  <span className="text-xs font-semibold text-fiyma-espresso">
                    Hi, {user.firstName}
                  </span>
                  <button 
                    onClick={handleLogout}
                    className="border border-fiyma-berry text-fiyma-berry hover:bg-fiyma-berry hover:text-fiyma-cream text-xs tracking-wider px-4 py-2.5 transition-all shadow-xs cursor-pointer"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link 
                    href="/signin" 
                    className="text-xs text-fiyma-espresso hover:text-fiyma-berry font-medium px-3 py-2 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link 
                    href="/signup" 
                    aria-label="Sign Up" 
                    className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs tracking-wider px-6 py-3 rounded-none transition-all flex items-center gap-2 shadow-sm font-medium"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </>
          )}
        </div>

        {/* Mobile Right Icons & Hamburger Button */}
        <div className="flex md:hidden items-center gap-4 text-fiyma-espresso">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Shopping bag with ${itemCount} items`}
            className="relative hover:text-fiyma-berry flex items-center cursor-pointer p-1"
          >
            <span className="text-xl">🛍️</span>
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-fiyma-berry text-fiyma-cream text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-sm">
                {itemCount}
              </span>
            )}
          </button>

          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle Mobile Menu"
            className="text-fiyma-espresso focus:outline-none p-1 cursor-pointer hover:text-fiyma-berry transition-colors"
          >
            {isMobileMenuOpen ? (
              <span className="text-xl font-bold">✕</span>
            ) : (
              <span className="text-xl font-bold">☰</span>
            )}
          </button>
        </div>

      </div>

      {/* Mobile Collapsed Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-fiyma-cream border-b border-fiyma-taupe/30 shadow-lg px-6 py-6 flex flex-col gap-4 z-50">
          <nav className="flex flex-col gap-3 text-sm font-medium text-fiyma-espresso">
            <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-fiyma-berry py-1 transition-colors">Home</Link>
            <Link href="/gallery" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-fiyma-berry py-1 transition-colors">Gallery</Link>
            <Link href="/about" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-fiyma-berry py-1 transition-colors">About</Link>
            <Link href="/contact" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-fiyma-berry py-1 transition-colors">Contact</Link>
            <Link href="/faq" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-fiyma-berry py-1 transition-colors">FAQs</Link>
          </nav>

          <hr className="border-fiyma-taupe/20 my-2" />

          {/* Mobile Auth State */}
          {!loading && (
            <div className="flex flex-col gap-3">
              {user ? (
                <div className="flex flex-col gap-3">
                  <span className="text-xs font-semibold text-fiyma-espresso">
                    Hi, {user.firstName}
                  </span>
                  <button 
                    onClick={handleLogout}
                    className="w-full border border-fiyma-berry text-fiyma-berry hover:bg-fiyma-berry hover:text-fiyma-cream text-xs tracking-wider py-2.5 transition-all shadow-xs text-center cursor-pointer font-medium"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link 
                    href="/signin" 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full text-center text-xs text-fiyma-espresso hover:text-fiyma-berry font-medium py-2.5 border border-fiyma-taupe/40 bg-fiyma-cream-light transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link 
                    href="/signup" 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-full bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs tracking-wider py-3 text-center transition-all shadow-sm font-medium"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
