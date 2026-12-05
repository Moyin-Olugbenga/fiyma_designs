import React from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Package,
  Layers,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Plus,
  Users,
} from "lucide-react";
import { prisma } from "@/app/lib/prisma";
import { OrderStatus, PaymentStatus } from "@/app/generated/prisma/enums";

export default async function AdminDashboardOverviewPage() {
  // Aggregate real-time statistics directly from Prisma
  let metrics = {
    totalRevenue: 0,
    totalOrders: 0,
    productionOrders: 0,
    totalProducts: 0,
    totalCollections: 0,
  };

  let recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    email: string;
    createdAt: Date;
    grandTotal: unknown;
    status: string;
  }> = [];
  let collections: Array<{
    id: string;
    name: string;
    status: string;
    sortOrder: number;
    _count?: { products: number };
  }> = [];

  try {
    const [
      revenueAgg,
      totalOrders,
      productionOrders,
      totalProducts,
      totalCollections,
      ordersQuery,
      collectionsQuery,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { paymentStatus: PaymentStatus.SUCCESS },
        _sum: { grandTotal: true },
      }),
      prisma.order.count(),
      prisma.order.count({
        where: {
          status: {
            in: [OrderStatus.CONFIRMED, OrderStatus.IN_PRODUCTION, OrderStatus.READY_TO_SHIP],
          },
        },
      }),
      prisma.product.count(),
      prisma.collection.count(),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { items: true, payments: true },
      }),
      prisma.collection.findMany({
        take: 3,
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: true } } },
      }),
    ]);

    metrics = {
      totalRevenue: Number(revenueAgg._sum.grandTotal || 0),
      totalOrders,
      productionOrders,
      totalProducts,
      totalCollections,
    };
    recentOrders = ordersQuery;
    collections = collectionsQuery;
  } catch (error) {
    console.warn("Dashboard overview query fallback:", error);
  }

  const statCards = [
    {
      label: "Total Sales Revenue",
      value: `₦${metrics.totalRevenue.toLocaleString()}`,
      subtext: "Verified paid orders",
      icon: TrendingUp,
      color: "text-emerald-700 bg-emerald-50 border-emerald-200",
    },
    {
      label: "Orders In Pipeline",
      value: metrics.productionOrders.toString(),
      subtext: "Production & fulfillment queue",
      icon: Clock,
      color: "text-amber-700 bg-amber-50 border-amber-200",
    },
    {
      label: "Active Catalog Pieces",
      value: metrics.totalProducts.toString(),
      subtext: "Ready to wear & Made to order",
      icon: Package,
      color: "text-indigo-700 bg-indigo-50 border-indigo-200",
    },
    {
      label: "Lookbook Collections",
      value: metrics.totalCollections.toString(),
      subtext: "Published editorials & lines",
      icon: Layers,
      color: "text-fiyma-berry bg-fiyma-cream border-fiyma-taupe/40",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header with Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-fiyma-taupe/30">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-fiyma-espresso">
            Dashboard Overview
          </h1>
          <p className="text-xs text-fiyma-espresso/70 mt-1">
            Real-time operations, inventory pipeline, and order fulfillment.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs tracking-wider uppercase px-4 py-2.5 transition-all shadow-sm flex items-center gap-2 font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Piece
          </Link>
          <Link
            href="/admin/lookbooks"
            className="bg-fiyma-cream-light hover:bg-fiyma-cream text-fiyma-espresso border border-fiyma-taupe/50 text-xs tracking-wider uppercase px-4 py-2.5 transition-all shadow-xs flex items-center gap-2 font-medium"
          >
            <Layers className="w-3.5 h-3.5" />
            Manage Lookbooks
          </Link>
          <Link
            href="/admin/users"
            className="bg-fiyma-cream-light hover:bg-fiyma-cream text-fiyma-espresso border border-fiyma-taupe/50 text-xs tracking-wider uppercase px-4 py-2.5 transition-all shadow-xs flex items-center gap-2 font-medium"
          >
            <Users className="w-3.5 h-3.5" />
            Staff & Admins
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className="bg-fiyma-cream-light p-5 rounded-sm border border-fiyma-taupe/30 shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-fiyma-espresso/70 uppercase tracking-wider">
                  {card.label}
                </span>
                <div
                  className={`w-8 h-8 rounded flex items-center justify-center border ${card.color}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div>
                <span className="font-serif text-2xl font-bold text-fiyma-espresso">
                  {card.value}
                </span>
                <p className="text-[11px] text-fiyma-espresso/50 mt-1">
                  {card.subtext}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Recent Orders + Lookbook Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Recent Orders Section */}
        <div className="lg:col-span-8 bg-fiyma-cream-light p-6 rounded-sm border border-fiyma-taupe/30 shadow-xs">
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-fiyma-taupe/20">
            <div>
              <h2 className="font-serif text-lg font-semibold text-fiyma-espresso">
                Recent Orders
              </h2>
              <p className="text-[11px] text-fiyma-espresso/60">
                Latest customer purchases awaiting production or dispatch
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-fiyma-berry hover:underline flex items-center gap-1"
            >
              View All Orders
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="text-center py-12 text-fiyma-espresso/60 text-xs">
              <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-40" />
              No customer orders received yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-fiyma-taupe/30 text-fiyma-espresso/60 uppercase tracking-wider text-[10px]">
                    <th className="pb-3 font-semibold">Order</th>
                    <th className="pb-3 font-semibold">Customer</th>
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 font-semibold">Total</th>
                    <th className="pb-3 font-semibold">Status</th>
                    <th className="pb-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-fiyma-taupe/15">
                  {recentOrders.map((order) => {
                    const statusColors: Record<string, string> = {
                      PENDING_PAYMENT: "bg-amber-50 text-amber-800 border-amber-200",
                      CONFIRMED: "bg-blue-50 text-blue-800 border-blue-200",
                      IN_PRODUCTION: "bg-purple-50 text-purple-800 border-purple-200",
                      READY_TO_SHIP: "bg-teal-50 text-teal-800 border-teal-200",
                      SHIPPED: "bg-indigo-50 text-indigo-800 border-indigo-200",
                      COMPLETED: "bg-emerald-50 text-emerald-800 border-emerald-200",
                      CANCELLED: "bg-rose-50 text-rose-800 border-rose-200",
                    };

                    const badgeColor =
                      statusColors[order.status] ||
                      "bg-fiyma-cream text-fiyma-espresso border-fiyma-taupe/30";

                    return (
                      <tr key={order.id} className="hover:bg-fiyma-cream/30">
                        <td className="py-3 font-semibold font-mono text-[11px] text-fiyma-espresso">
                          {order.orderNumber}
                        </td>
                        <td className="py-3">
                          <p className="font-medium text-fiyma-espresso">
                            {order.customerName}
                          </p>
                          <p className="text-[10px] text-fiyma-espresso/50">
                            {order.email}
                          </p>
                        </td>
                        <td className="py-3 text-fiyma-espresso/60">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 font-semibold">
                          ₦{Number(order.grandTotal).toLocaleString()}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold border ${badgeColor}`}
                          >
                            {order.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <Link
                            href={`/admin/orders?focus=${order.id}`}
                            className="text-fiyma-berry hover:underline text-[11px] font-medium"
                          >
                            Manage →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Lookbooks & Editorial Collections Card */}
        <div className="lg:col-span-4 bg-fiyma-cream-light p-6 rounded-sm border border-fiyma-taupe/30 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-fiyma-taupe/20">
              <h2 className="font-serif text-lg font-semibold text-fiyma-espresso">
                Active Lookbooks
              </h2>
              <Link
                href="/admin/lookbooks"
                className="text-xs font-semibold text-fiyma-berry hover:underline"
              >
                Manage
              </Link>
            </div>

            <div className="space-y-3">
              {collections.map((coll) => (
                <div
                  key={coll.id}
                  className="p-3 border border-fiyma-taupe/30 rounded flex items-center justify-between hover:border-fiyma-berry transition-colors bg-fiyma-cream/40"
                >
                  <div>
                    <h3 className="font-serif text-sm font-semibold text-fiyma-espresso">
                      {coll.name}
                    </h3>
                    <p className="text-[11px] text-fiyma-espresso/60">
                      {coll._count?.products || 0} pieces · {coll.status}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-fiyma-berry bg-fiyma-berry/10 px-2 py-0.5 rounded">
                    Sort #{coll.sortOrder}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-fiyma-taupe/20">
            <Link
              href="/admin/lookbooks"
              className="w-full bg-fiyma-berry text-fiyma-cream hover:bg-fiyma-berry-hover text-xs tracking-wider uppercase py-3 rounded text-center block transition-all font-medium shadow-sm"
            >
              + Create New Lookbook Collection
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}

