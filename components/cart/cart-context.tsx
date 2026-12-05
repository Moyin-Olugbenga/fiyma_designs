"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useTransition,
  useCallback,
} from "react";
import {
  CartDTO,
  CartItemDTO,
  getCartAction,
  addToCartAction,
  updateCartItemQuantityAction,
  removeCartItemAction,
  clearCartAction,
  AddToCartInput,
} from "@/app/actions/cart";
import {
  initializeCheckoutAction,
  CheckoutActionInput,
} from "@/app/actions/checkout";

export interface OptimisticProductMeta {
  id: string;
  name: string;
  slug?: string;
  basePrice: number;
  currency?: string;
  imageUrl?: string | null;
  type?: string;
}

export interface OptimisticVariantMeta {
  id: string;
  name: string;
  sku?: string | null;
  priceAdjustment?: number;
}

export interface AddItemOptions extends AddToCartInput {
  optimisticProduct?: OptimisticProductMeta;
  optimisticVariant?: OptimisticVariantMeta | null;
}

interface CartContextValue {
  cart: CartDTO;
  itemCount: number;
  subtotal: number;
  isOpen: boolean;
  drawerStep: "cart" | "details";
  isLoading: boolean;
  isPending: boolean;
  isCheckingOut: boolean;
  toast: { type: "success" | "error"; message: string } | null;
  openCart: () => void;
  openCheckout: () => void;
  setDrawerStep: (step: "cart" | "details") => void;
  closeCart: () => void;
  toggleCart: () => void;
  clearToast: () => void;
  refreshCart: () => Promise<void>;
  addItem: (options: AddItemOptions) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<boolean>;
  removeItem: (itemId: string) => Promise<boolean>;
  clearCart: () => Promise<boolean>;
  checkout: (details?: CheckoutActionInput) => Promise<{
    success: boolean;
    redirectUrl?: string;
    error?: string;
  }>;
}

const emptyCart: CartDTO = {
  id: "",
  userId: null,
  status: "ACTIVE",
  items: [],
  itemCount: 0,
  subtotal: 0,
  currency: "NGN",
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "fiymah_cart_cache";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartDTO>(emptyCart);
  const [isOpen, setIsOpen] = useState(false);
  const [drawerStep, setDrawerStep] = useState<"cart" | "details">("cart");
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ type, message });
      setTimeout(() => {
        setToast((current) => (current?.message === message ? null : current));
      }, 4000);
    },
    []
  );

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  const updateCartState = useCallback((newCart: CartDTO) => {
    setCart(newCart);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newCart));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await getCartAction();
      if (res.success && res.data) {
        updateCartState(res.data);
      }
    } catch (err) {
      console.error("Cart sync failed:", err);
    } finally {
      setIsLoading(false);
    }
  }, [updateCartState]);

  // Initial Cart Mount & Server Sync
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as CartDTO;
        if (parsed && Array.isArray(parsed.items)) {
          setCart(parsed);
        }
      }
    } catch {
      // Ignore localStorage parse errors
    }

    refreshCart();
  }, [refreshCart]);

  const openCart = useCallback(() => {
    setDrawerStep("cart");
    setIsOpen(true);
  }, []);

  const openCheckout = useCallback(() => {
    setDrawerStep("details");
    setIsOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setIsOpen(false);
    setDrawerStep("cart");
  }, []);

  const toggleCart = useCallback(() => {
    setIsOpen((prev) => {
      if (prev) setDrawerStep("cart");
      return !prev;
    });
  }, []);

  /**
   * Optimistically add item to cart and sync with Prisma
   */
  const addItem = useCallback(
    async (options: AddItemOptions): Promise<boolean> => {
      const prevCart = cart;
      const unitPrice =
        (options.optimisticProduct?.basePrice || 0) +
        (options.optimisticVariant?.priceAdjustment || 0);
      const qtyToAdd = options.quantity || 1;

      const existingIndex = prevCart.items.findIndex((item) => {
        const sameProduct = item.productId === options.productId;
        const sameVariant =
          (item.variantId || null) === (options.variantId || null);
        const sameOptions =
          JSON.stringify(item.selectedOptions || {}) ===
          JSON.stringify(options.selectedOptions || {});
        return sameProduct && sameVariant && sameOptions;
      });

      let updatedItems: CartItemDTO[];

      if (existingIndex > -1) {
        updatedItems = prevCart.items.map((item, idx) => {
          if (idx !== existingIndex) return item;
          const newQty = item.quantity + qtyToAdd;
          return {
            ...item,
            quantity: newQty,
            totalPrice: item.unitPrice * newQty,
            notes: options.notes || item.notes,
          };
        });
      } else {
        const tempId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const optimisticItem: CartItemDTO = {
          id: tempId,
          cartId: prevCart.id || "temp-cart",
          productId: options.productId,
          variantId: options.variantId || null,
          measurementProfileId: options.measurementProfileId || null,
          quantity: qtyToAdd,
          selectedOptions: options.selectedOptions || null,
          customMeasurements: options.customMeasurements || null,
          notes: options.notes || null,
          unitPrice,
          totalPrice: unitPrice * qtyToAdd,
          product: {
            id: options.productId,
            name: options.optimisticProduct?.name || "Luxury Garment",
            slug: options.optimisticProduct?.slug || "",
            basePrice: options.optimisticProduct?.basePrice || unitPrice,
            currency: options.optimisticProduct?.currency || "NGN",
            primaryImageUrl: options.optimisticProduct?.imageUrl || null,
            type: options.optimisticProduct?.type,
          },
          variant: options.optimisticVariant
            ? {
                id: options.optimisticVariant.id,
                name: options.optimisticVariant.name,
                sku: options.optimisticVariant.sku || null,
                priceAdjustment:
                  options.optimisticVariant.priceAdjustment || 0,
                isAvailable: true,
              }
            : null,
        };

        updatedItems = [optimisticItem, ...prevCart.items];
      }

      const optimisticCart: CartDTO = {
        ...prevCart,
        items: updatedItems,
        itemCount: updatedItems.reduce((sum, it) => sum + it.quantity, 0),
        subtotal: updatedItems.reduce((sum, it) => sum + it.totalPrice, 0),
      };

      updateCartState(optimisticCart);
      setIsOpen(true);
      showToast(
        `Added "${options.optimisticProduct?.name || "Item"}" to your bag.`
      );

      return new Promise<boolean>((resolve) => {
        startTransition(async () => {
          try {
            const res = await addToCartAction({
              productId: options.productId,
              variantId: options.variantId,
              measurementProfileId: options.measurementProfileId,
              quantity: options.quantity,
              selectedOptions: options.selectedOptions,
              customMeasurements: options.customMeasurements,
              notes: options.notes,
            });

            if (res.success && res.data) {
              updateCartState(res.data);
              resolve(true);
            } else {
              updateCartState(prevCart);
              showToast(
                res.error || "Could not add item to bag. Please try again.",
                "error"
              );
              resolve(false);
            }
          } catch (err) {
            updateCartState(prevCart);
            showToast(
              err instanceof Error
                ? err.message
                : "An unexpected error occurred",
              "error"
            );
            resolve(false);
          }
        });
      });
    },
    [cart, updateCartState, showToast]
  );

  /**
   * Optimistically update quantity and sync with Prisma
   */
  const updateQuantity = useCallback(
    async (itemId: string, quantity: number): Promise<boolean> => {
      if (itemId.startsWith("opt-")) {
        showToast("Syncing item with your bag, please try again.", "error");
        return false;
      }

      const prevCart = cart;

      const updatedItems: CartItemDTO[] =
        quantity <= 0
          ? prevCart.items.filter((item) => item.id !== itemId)
          : prevCart.items.map((item) => {
              if (item.id !== itemId) return item;
              return {
                ...item,
                quantity,
                totalPrice: item.unitPrice * quantity,
              };
            });

      const optimisticCart: CartDTO = {
        ...prevCart,
        items: updatedItems,
        itemCount: updatedItems.reduce((sum, it) => sum + it.quantity, 0),
        subtotal: updatedItems.reduce((sum, it) => sum + it.totalPrice, 0),
      };

      updateCartState(optimisticCart);

      return new Promise<boolean>((resolve) => {
        startTransition(async () => {
          try {
            const res = await updateCartItemQuantityAction(itemId, quantity);
            if (res.success && res.data) {
              updateCartState(res.data);
              resolve(true);
            } else {
              updateCartState(prevCart);
              showToast(res.error || "Failed to update quantity.", "error");
              resolve(false);
            }
          } catch (err) {
            updateCartState(prevCart);
            showToast(
              err instanceof Error ? err.message : "Quantity update error",
              "error"
            );
            resolve(false);
          }
        });
      });
    },
    [cart, updateCartState, showToast]
  );

  /**
   * Optimistically remove an item and sync with Prisma
   */
  const removeItem = useCallback(
    async (itemId: string): Promise<boolean> => {
      if (itemId.startsWith("opt-")) {
        showToast("Syncing item with your bag, please try again.", "error");
        return false;
      }

      const prevCart = cart;
      const targetItem = prevCart.items.find((item) => item.id === itemId);

      const updatedItems = prevCart.items.filter((item) => item.id !== itemId);
      const optimisticCart: CartDTO = {
        ...prevCart,
        items: updatedItems,
        itemCount: updatedItems.reduce((sum, it) => sum + it.quantity, 0),
        subtotal: updatedItems.reduce((sum, it) => sum + it.totalPrice, 0),
      };

      updateCartState(optimisticCart);
      if (targetItem) {
        showToast(`Removed "${targetItem.product.name}" from bag.`);
      }

      return new Promise<boolean>((resolve) => {
        startTransition(async () => {
          try {
            const res = await removeCartItemAction(itemId);
            if (res.success && res.data) {
              updateCartState(res.data);
              resolve(true);
            } else {
              updateCartState(prevCart);
              showToast(res.error || "Failed to remove item.", "error");
              resolve(false);
            }
          } catch (err) {
            updateCartState(prevCart);
            showToast(
              err instanceof Error ? err.message : "Failed to remove item",
              "error"
            );
            resolve(false);
          }
        });
      });
    },
    [cart, updateCartState, showToast]
  );

  /**
   * Clear active shopping bag
   */
  const clearCart = useCallback(async (): Promise<boolean> => {
    const prevCart = cart;
    updateCartState(emptyCart);

    try {
      const res = await clearCartAction();
      if (res.success && res.data) {
        updateCartState(res.data);
        return true;
      }
      updateCartState(prevCart);
      return false;
    } catch {
      updateCartState(prevCart);
      return false;
    }
  }, [cart, updateCartState]);

  /**
   * Place order via manual bank transfer Server Action & route to confirmation/bank details
   */
  const checkout = useCallback(
    async (
      details?: CheckoutActionInput
    ): Promise<{
      success: boolean;
      redirectUrl?: string;
      error?: string;
    }> => {
      if (cart.items.length === 0) {
        showToast("Your shopping bag is empty.", "error");
        return { success: false, error: "Cart is empty" };
      }

      setIsCheckingOut(true);
      try {
        const res = await initializeCheckoutAction(details);

        if (res.success && res.data?.redirectUrl) {
          updateCartState(emptyCart);
          closeCart();
          window.location.href = res.data.redirectUrl;
          return {
            success: true,
            redirectUrl: res.data.redirectUrl,
          };
        } else {
          showToast(
            res.error || "Checkout could not be initialized.",
            "error"
          );
          return { success: false, error: res.error };
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Checkout initialization error";
        showToast(msg, "error");
        return { success: false, error: msg };
      } finally {
        setIsCheckingOut(false);
      }
    },
    [cart, showToast, updateCartState, closeCart]
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount: cart.itemCount,
        subtotal: cart.subtotal,
        isOpen,
        drawerStep,
        isLoading,
        isPending,
        isCheckingOut,
        toast,
        openCart,
        openCheckout,
        setDrawerStep,
        closeCart,
        toggleCart,
        clearToast,
        refreshCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        checkout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
