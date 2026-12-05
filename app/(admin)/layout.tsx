import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/api/services/auth/guards";
import { UserRole } from "@/app/generated/prisma/enums";
import AdminSidebar from "@/components/admin/admin-sidebar";

export const metadata = {
  title: "Admin Management Portal | Fiyma Designs",
  description: "Executive catalog, orders, lookbooks, and governance portal for Fiyma Designs.",
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  // 1. Unauthenticated users are blocked and redirected to sign-in
  if (!user) {
    redirect(
      "/signin?error=unauthorized&callbackUrl=" + encodeURIComponent("/admin/dashboard")
    );
  }

  // 2. Regular customers are blocked and redirected to storefront home
  if (user.role === UserRole.CUSTOMER) {
    redirect("/?error=unauthorized");
  }

  const serializedUser = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
  };

  return (
    <div className="min-h-screen bg-fiyma-cream flex flex-col md:flex-row antialiased text-fiyma-espresso">
      {/* Warm Cream Admin Sidebar with Burgundy Accents & Conditional Super Admin Link */}
      <AdminSidebar user={serializedUser} />

      {/* Main Admin Viewport Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-fiyma-cream">
        <main className="flex-1 p-6 md:p-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
