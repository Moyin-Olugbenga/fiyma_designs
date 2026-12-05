"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Layers,
  LogOut,
  ExternalLink,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

export interface AdminSidebarProps {
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    role: string;
  };
}

export default function AdminSidebar({ user }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logoutAction();
      router.push("/signin");
      router.refresh();
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const isSuperAdmin = user.role === "SUPER_ADMIN";

  // Base navigation items accessible to all authorized management personnel
  const baseNavItems = [
    {
      label: "Overview",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
      isActive: (path: string) => path === "/admin" || path === "/admin/dashboard",
    },
    {
      label: "Products",
      href: "/admin/products",
      icon: Package,
      isActive: (path: string) => path.startsWith("/admin/products"),
    },
    {
      label: "Orders",
      href: "/admin/orders",
      icon: ShoppingBag,
      isActive: (path: string) => path.startsWith("/admin/orders"),
    },
    {
      label: "Lookbooks",
      href: "/admin/lookbooks",
      icon: Layers,
      isActive: (path: string) => path.startsWith("/admin/lookbooks"),
    },
  ];

  return (
    <aside className="w-64 bg-fiyma-cream text-fiyma-espresso min-h-screen flex flex-col justify-between shrink-0 border-r border-fiyma-taupe/30 shadow-xs">
      <div>
        {/* Brand Header */}
        <div className="p-6 border-b border-fiyma-taupe/30">
          <Link href="/admin/dashboard" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded bg-fiyma-berry flex items-center justify-center font-serif font-bold text-fiyma-cream shadow-sm group-hover:bg-fiyma-berry-hover transition-colors">
              F
            </div>
            <div>
              <span className="font-serif tracking-widest text-sm font-bold uppercase text-fiyma-espresso group-hover:text-fiyma-berry transition-colors">
                Fiyma Designs
              </span>
              <p className="text-[10px] tracking-wider uppercase text-fiyma-espresso/60 font-semibold">
                {isSuperAdmin ? "Super Admin Portal" : "Admin Dashboard"}
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1.5">
          <p className="px-3 text-[10px] uppercase tracking-wider text-fiyma-espresso/50 font-bold mb-2">
            Store Management
          </p>

          {/* Standard navigation: Products, Orders, Lookbooks */}
          {baseNavItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActive(pathname);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded text-xs font-medium transition-all ${
                  active
                    ? "bg-fiyma-berry text-fiyma-cream shadow-xs font-semibold"
                    : "text-fiyma-espresso/80 hover:text-fiyma-berry hover:bg-fiyma-cream-light"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-fiyma-cream" : "text-fiyma-espresso/60"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Conditional Navigation Link: Admin Management (SUPER_ADMIN ONLY) */}
          {isSuperAdmin && (
            <div className="pt-2">
              <p className="px-3 text-[10px] uppercase tracking-wider text-fiyma-berry font-bold mb-1.5">
                Governance
              </p>
              <Link
                href="/admin/users"
                className={`flex items-center justify-between px-3.5 py-2.5 rounded text-xs font-medium transition-all ${
                  pathname.startsWith("/admin/users")
                    ? "bg-fiyma-berry text-fiyma-cream shadow-xs font-semibold"
                    : "text-fiyma-espresso/80 hover:text-fiyma-berry hover:bg-fiyma-cream-light"
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck
                    className={`w-4 h-4 shrink-0 ${
                      pathname.startsWith("/admin/users") ? "text-fiyma-cream" : "text-fiyma-berry"
                    }`}
                  />
                  <span>Admin Management</span>
                </div>
                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                    pathname.startsWith("/admin/users")
                      ? "bg-fiyma-cream/20 text-fiyma-cream border-fiyma-cream/30"
                      : "bg-fiyma-berry/10 text-fiyma-berry border-fiyma-berry/20"
                  }`}
                >
                  Super
                </span>
              </Link>
            </div>
          )}

          {/* Customer Store Link */}
          <div className="pt-4 mt-4 border-t border-fiyma-taupe/20">
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-between px-3.5 py-2 text-xs text-fiyma-espresso/70 hover:text-fiyma-berry hover:bg-fiyma-cream-light rounded transition-colors"
            >
              <span className="flex items-center gap-2 font-medium">
                <ExternalLink className="w-3.5 h-3.5" />
                View Customer Store
              </span>
              <span className="text-[10px] text-fiyma-espresso/40">↗</span>
            </Link>
          </div>
        </nav>
      </div>

      {/* User Profile Footer */}
      <div className="p-4 border-t border-fiyma-taupe/30 bg-fiyma-cream-light">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-fiyma-berry/10 border border-fiyma-berry/30 flex items-center justify-center text-xs font-bold text-fiyma-berry shrink-0">
              {user.firstName ? user.firstName[0] : "A"}
              {user.lastName ? user.lastName[0] : ""}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-fiyma-espresso truncate">
                {user.firstName || "Admin"} {user.lastName || ""}
              </p>
              <div className="flex items-center gap-1">
                {isSuperAdmin ? (
                  <ShieldCheck className="w-3 h-3 text-fiyma-berry shrink-0" />
                ) : (
                  <UserCheck className="w-3 h-3 text-fiyma-espresso/60 shrink-0" />
                )}
                <span className="text-[10px] text-fiyma-espresso/60 tracking-wide font-medium truncate">
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sign Out CTA Button */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 text-xs text-fiyma-espresso/70 hover:text-rose-700 hover:bg-rose-50 py-2 transition-colors border border-fiyma-taupe/30 hover:border-rose-200 rounded cursor-pointer font-medium"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
