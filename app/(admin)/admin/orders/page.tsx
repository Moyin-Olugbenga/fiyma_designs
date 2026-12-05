"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Eye,
} from "lucide-react";

interface OrderItem {
  id: string;
  productName: string;
  productSku: string | null;
  productImageUrl: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  variantSnapshot: { name?: string; attributes?: Record<string, unknown> } | null;
  customizationSnapshot: Record<string, unknown> | null;
  measurementSnapshot: Record<string, unknown> | null;
}

interface ShippingAddressSnapshot {
  recipientName?: string;
  phone?: string;
  line1?: string;
  line2?: string | null;
  city?: string;
  state?: string;
  country?: string;
}

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  email: string;
  phone: string;
  status: string;
  paymentStatus: string;
  currency: string;
  subtotal: number;
  shippingTotal: number;
  grandTotal: number;
  fulfillmentMethod: string;
  shippingAddress: ShippingAddressSnapshot | string | null;
  customerNotes: string | null;
  adminNotes: string | null;
  createdAt: string;
  items: OrderItem[];
  payments: Array<{
    id: string;
    provider: string;
    status: string;
    amount: number;
    providerReference: string;
  }>;
  statusEvents: Array<{
    id: string;
    fromStatus?: string;
    toStatus: string;
    note?: string;
    createdAt: string;
  }>;
}

const statusOptions = [
  { value: "ALL", label: "All Orders" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "IN_PRODUCTION", label: "In Production" },
  { value: "READY_TO_SHIP", label: "Ready to Ship" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

function formatShippingAddress(
  raw: ShippingAddressSnapshot | string | null
): string {
  if (!raw) return "";
  let addr: ShippingAddressSnapshot | null = null;
  if (typeof raw === "string") {
    try {
      addr = JSON.parse(raw) as ShippingAddressSnapshot;
    } catch {
      return raw;
    }
  } else {
    addr = raw;
  }
  const parts = [
    addr.recipientName,
    addr.line1,
    addr.line2,
    [addr.city, addr.state].filter(Boolean).join(", "),
    addr.phone,
  ].filter(Boolean);
  return parts.join("\n");
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Status Update Modal State
  const [selectedOrderForStatus, setSelectedOrderForStatus] =
    useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [newPaymentStatus, setNewPaymentStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // View Details Modal State
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);

  // Feedback Notifications
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadOrdersData = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (statusFilter !== "ALL") params.set("status", statusFilter);

    const res = await fetch(`/api/admin/orders?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      return { ok: true as const, orders: (data.orders || []) as Order[] };
    }
    const err = await res.json().catch(() => ({}));
    return {
      ok: false as const,
      error: (err.error as string) || "Failed to load customer orders.",
    };
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    loadOrdersData()
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setOrders(res.orders);
        } else {
          setErrorMessage(res.error);
        }
      })
      .catch(() => {
        if (active) {
          setErrorMessage("Network error connecting to orders endpoint.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadOrdersData]);

  const refreshOrders = async () => {
    setIsLoading(true);
    try {
      const res = await loadOrdersData();
      if (res.ok) {
        setOrders(res.orders);
      } else {
        setErrorMessage(res.error);
      }
    } catch {
      setErrorMessage("Network error connecting to orders endpoint.");
    } finally {
      setIsLoading(false);
    }
  };

  const openStatusModal = (order: Order) => {
    setSelectedOrderForStatus(order);
    setNewStatus(order.status);
    setNewPaymentStatus(order.paymentStatus);
    setStatusNote("");
    setAdminNotes(order.adminNotes || "");
    setErrorMessage(null);
  };

  const handleUpdateStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderForStatus) return;

    setIsUpdatingStatus(true);
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/admin/orders/${selectedOrderForStatus.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: newStatus,
            paymentStatus: newPaymentStatus || undefined,
            note: statusNote.trim() || undefined,
            adminNotes: adminNotes.trim() || undefined,
          }),
        }
      );

      const responseData = await res.json();

      if (res.ok) {
        setSuccessMessage(
          `Order #${selectedOrderForStatus.orderNumber} updated (${newStatus.replace(
            /_/g,
            " "
          )} · Payment: ${newPaymentStatus}).`
        );
        setSelectedOrderForStatus(null);
        await refreshOrders();
        setTimeout(() => setSuccessMessage(null), 4000);
      } else if (res.status === 403) {
        setErrorMessage("Access Denied: You lack MANAGE_ORDERS permissions.");
      } else {
        setErrorMessage(responseData.error || "Failed to update order status.");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Network error submitting status change."
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const statusColors: Record<string, string> = {
    PENDING_PAYMENT: "bg-amber-50 text-amber-800 border-amber-200",
    CONFIRMED: "bg-blue-50 text-blue-800 border-blue-200",
    IN_PRODUCTION: "bg-purple-50 text-purple-800 border-purple-200",
    READY_TO_SHIP: "bg-teal-50 text-teal-800 border-teal-200",
    SHIPPED: "bg-indigo-50 text-indigo-800 border-indigo-200",
    COMPLETED: "bg-emerald-50 text-emerald-800 border-emerald-200",
    CANCELLED: "bg-rose-50 text-rose-800 border-rose-200",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-fiyma-taupe/30">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-fiyma-espresso">
            Orders & Production Pipeline
          </h1>
          <p className="text-xs text-fiyma-espresso/70 mt-1">
            Verify manual bank transfers, track tailoring status, and manage delivery dispatch.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between rounded">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between rounded">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-fiyma-cream-light p-4 border border-fiyma-taupe/30 rounded flex flex-col md:flex-row gap-4 items-center justify-between shadow-xs">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {statusOptions.map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setIsLoading(true);
                setStatusFilter(tab.value);
              }}
              className={`text-xs px-3 py-1.5 rounded transition-all font-medium whitespace-nowrap cursor-pointer ${
                statusFilter === tab.value
                  ? "bg-fiyma-berry text-fiyma-cream shadow-xs"
                  : "bg-fiyma-cream text-fiyma-espresso hover:bg-fiyma-taupe/20"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-fiyma-espresso/40" />
          <input
            type="text"
            placeholder="Search by order #, customer, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-fiyma-cream-light border border-fiyma-taupe/30 rounded shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-fiyma-espresso/50 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-fiyma-berry mb-2" />
            Loading orders from database...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-20 text-center text-fiyma-espresso/50 text-xs">
            <ShoppingBag className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No customer orders found matching criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-fiyma-cream/40 border-b border-fiyma-taupe/30 text-[10px] text-fiyma-espresso/70 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Order</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Items</th>
                  <th className="py-3 px-4 font-semibold">Fulfillment</th>
                  <th className="py-3 px-4 font-semibold">Total (NGN)</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fiyma-taupe/15">
                {orders.map((o) => {
                  const paymentBadge =
                    o.paymentStatus === "SUCCESS"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-amber-50 text-amber-800 border-amber-200";

                  return (
                    <tr key={o.id} className="hover:bg-fiyma-cream/20">
                      <td className="py-3 px-4">
                        <p className="font-mono font-bold text-fiyma-espresso">
                          {o.orderNumber}
                        </p>
                        <span className="text-[10px] text-fiyma-espresso/50">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-semibold text-fiyma-espresso">
                          {o.customerName}
                        </p>
                        <p className="text-[10px] text-fiyma-espresso/60">
                          {o.email}
                        </p>
                      </td>

                      <td className="py-3 px-4 text-fiyma-espresso/80">
                        {o.items.length === 1 ? (
                          <span>
                            {o.items[0].productName} × {o.items[0].quantity}
                          </span>
                        ) : (
                          <span>
                            {o.items[0]?.productName} + {o.items.length - 1}{" "}
                            more
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-[11px]">
                        <span className="font-medium text-fiyma-espresso">
                          {o.fulfillmentMethod}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-bold text-fiyma-espresso">
                        ₦{Number(o.grandTotal).toLocaleString()}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${paymentBadge}`}
                        >
                          {o.paymentStatus}
                        </span>
                        {o.payments?.[0]?.provider && (
                          <p className="text-[9px] text-fiyma-espresso/50 mt-0.5">
                            {o.payments[0].provider}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                            statusColors[o.status] ||
                            "bg-fiyma-cream text-fiyma-espresso border-fiyma-taupe/30"
                          }`}
                        >
                          {o.status.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openStatusModal(o)}
                            className="bg-fiyma-berry/10 hover:bg-fiyma-berry hover:text-fiyma-cream text-fiyma-berry px-2.5 py-1 rounded text-[10px] font-semibold transition-colors cursor-pointer"
                          >
                            Update Status
                          </button>
                          <button
                            onClick={() => setViewingOrder(o)}
                            className="p-1 text-fiyma-espresso/60 hover:text-fiyma-espresso transition-colors cursor-pointer"
                            title="View order details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Update Status & Payment Verification Modal */}
      {selectedOrderForStatus && (
        <div className="fixed inset-0 z-50 bg-fiyma-plum/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-fiyma-cream-light w-full max-w-lg rounded border border-fiyma-taupe/40 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-fiyma-taupe/30">
              <div>
                <h3 className="font-serif text-base font-bold text-fiyma-espresso">
                  Update Order & Payment Status
                </h3>
                <p className="text-xs text-fiyma-espresso/60 font-mono">
                  Order: #{selectedOrderForStatus.orderNumber} (
                  {selectedOrderForStatus.customerName})
                </p>
              </div>
              <button
                onClick={() => setSelectedOrderForStatus(null)}
                className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form
              onSubmit={handleUpdateStatusSubmit}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Order Status *
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded font-medium"
                  >
                    <option value="PENDING_PAYMENT">PENDING PAYMENT</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="IN_PRODUCTION">IN PRODUCTION</option>
                    <option value="READY_TO_SHIP">READY TO SHIP</option>
                    <option value="SHIPPED">SHIPPED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Bank Transfer Payment Status
                  </label>
                  <select
                    value={newPaymentStatus}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewPaymentStatus(val);
                      if (
                        val === "SUCCESS" &&
                        newStatus === "PENDING_PAYMENT"
                      ) {
                        setNewStatus("CONFIRMED");
                      }
                    }}
                    className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded font-medium"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="SUCCESS">SUCCESS (Transfer Verified)</option>
                    <option value="FAILED">FAILED</option>
                    <option value="REFUNDED">REFUNDED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Status Change Timeline Note (Customer / Audit visible)
                </label>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g. Bank transfer verified on WhatsApp; tailoring started."
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Internal Admin Notes
                </label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Private production remarks..."
                  className="w-full p-2.5 bg-fiyma-cream/50 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-fiyma-taupe/20">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForStatus(null)}
                  className="px-4 py-2 border border-fiyma-taupe/40 text-fiyma-espresso rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className="px-5 py-2 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream rounded font-medium flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isUpdatingStatus ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Save & Update Status"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Order Details Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 bg-fiyma-plum/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-fiyma-cream-light w-full max-w-2xl rounded border border-fiyma-taupe/40 shadow-2xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-fiyma-taupe/30">
              <div>
                <h3 className="font-serif text-lg font-bold text-fiyma-espresso">
                  Order Details · #{viewingOrder.orderNumber}
                </h3>
                <p className="text-xs text-fiyma-espresso/60">
                  Placed on {new Date(viewingOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setViewingOrder(null)}
                className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-fiyma-cream/40 p-4 rounded text-xs">
              <div>
                <p className="font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso/60 mb-1">
                  Customer Information
                </p>
                <p className="font-bold text-fiyma-espresso">
                  {viewingOrder.customerName}
                </p>
                <p>{viewingOrder.email}</p>
                <p>{viewingOrder.phone}</p>
              </div>
              <div>
                <p className="font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso/60 mb-1">
                  Fulfillment & Delivery
                </p>
                <p className="font-semibold">
                  Method: {viewingOrder.fulfillmentMethod}
                </p>
                {viewingOrder.shippingAddress && (
                  <p className="text-fiyma-espresso/80 mt-1 whitespace-pre-wrap">
                    {formatShippingAddress(viewingOrder.shippingAddress)}
                  </p>
                )}
              </div>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso/60 mb-2">
                Order Items ({viewingOrder.items.length})
              </p>
              <div className="divide-y divide-fiyma-taupe/20 border border-fiyma-taupe/30 rounded overflow-hidden">
                {viewingOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 flex items-center justify-between text-xs bg-fiyma-cream-light"
                  >
                    <div>
                      <p className="font-semibold text-fiyma-espresso">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-fiyma-espresso/60">
                        Qty: {item.quantity} × ₦
                        {Number(item.unitPrice).toLocaleString()}
                      </p>
                      {item.variantSnapshot?.name && (
                        <p className="text-[10px] text-fiyma-berry">
                          Size/Variant: {item.variantSnapshot.name}
                        </p>
                      )}
                    </div>
                    <span className="font-bold">
                      ₦{Number(item.lineTotal).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-xs space-y-1 pt-2 border-t border-fiyma-taupe/20 text-right">
              <p className="text-fiyma-espresso/70">
                Subtotal: ₦{Number(viewingOrder.subtotal).toLocaleString()}
              </p>
              <p className="text-fiyma-espresso/70">
                Shipping: ₦{Number(viewingOrder.shippingTotal).toLocaleString()}
              </p>
              <p className="font-serif font-bold text-sm text-fiyma-berry pt-1">
                Grand Total: ₦{Number(viewingOrder.grandTotal).toLocaleString()}
              </p>
            </div>

            <div className="flex justify-end pt-4 border-t border-fiyma-taupe/30">
              <button
                onClick={() => setViewingOrder(null)}
                className="px-6 py-2 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream rounded text-xs uppercase tracking-wider font-medium shadow-xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
