/**
 * src/components/FooterCart/FooterCart.js
 * Barra flotante móvil para checkout, selección de vendedor WhatsApp en tiempo real
 * y redirección directa a WhatsApp tras registrar el pedido.
 */

import React, { useState, useEffect, useCallback } from "react";
import { useCart, useCheckout, useWhatsApp } from "@/hooks";
import { MarketplaceAuthModal } from "../Auth/MarketplaceAuthModal";
import { CheckoutAddressModal } from "./CheckoutAddressModal";
import { formatCurrency } from "@/utils/formatters";
import { BsWhatsapp } from "react-icons/bs";
import styles from "./FooterCart.module.scss";
import { toast } from "sonner";

export function FooterCart({ hideMobileBar = false, onOrderComplete } = {}) {
  const { cart, isAuthenticated, user, grandTotal } = useCart();
  const { sellers } = useWhatsApp();
  const {
    addresses,
    selectedAddressId,
    setSelectedAddressId,
    customAddress,
    setCustomAddress,
    orderNotes,
    setOrderNotes,
    isSubmitting,
    submitOrder,
    buildWhatsAppLink,
  } = useCheckout();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [selectedLine, setSelectedLine] = useState(null);

  useEffect(() => {
    if (addresses && addresses.length > 0 && !selectedAddressId) {
      setSelectedAddressId(addresses[0].id);
    }
  }, [addresses, selectedAddressId, setSelectedAddressId]);

  useEffect(() => {
    if (sellers && sellers.length > 0) {
      const stillExists = sellers.some((s) => s.phone_number === selectedLine);
      if (!selectedLine || !stillExists) {
        setSelectedLine(sellers[0].phone_number);
      }
    }
  }, [sellers, selectedLine]);

  const handleCheckoutClick = useCallback(() => {
    if (!cart || cart.length === 0) {
      toast.error("Agrega productos al carrito antes de continuar");
      return;
    }
    if (isAuthenticated && user) {
      setIsAddressModalOpen(true);
    } else {
      setIsAuthModalOpen(true);
    }
  }, [cart, isAuthenticated, user]);

  useEffect(() => {
    const handleTrigger = () => handleCheckoutClick();
    window.addEventListener("trigger_cart_checkout", handleTrigger);
    return () => window.removeEventListener("trigger_cart_checkout", handleTrigger);
  }, [handleCheckoutClick]);

  const handleAuthSuccess = () => {
    setIsAuthModalOpen(false);
    setIsAddressModalOpen(true);
  };

  const resolveDeliveryTarget = () => {
    if (selectedAddressId && selectedAddressId !== "custom" && selectedAddressId !== "default") {
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (found) {
        return { deliveryAddress: found.address || found.name || "", branchId: found.id };
      }
    }
    return { deliveryAddress: customAddress.trim() || user?.address || "", branchId: null };
  };

  const handleConfirmOrder = async () => {
    if (isSubmitting) return;
    try {
      const { deliveryAddress, branchId } = resolveDeliveryTarget();
      const createdOrder = await submitOrder({
        deliveryAddress,
        notes: orderNotes.trim(),
        customerBranchId: branchId,
      });

      setIsAddressModalOpen(false);
      if (onOrderComplete) onOrderComplete();

      const targetPhone = selectedLine || sellers?.[0]?.phone_number;
      const waLink = buildWhatsAppLink(createdOrder, targetPhone);
      if (waLink && typeof window !== "undefined") {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
        if (isMobile) {
          const nativeUrl = waLink.replace(/^https:\/\/wa\.me\/(\d+)\?/, "whatsapp://send?phone=$1&");
          window.location.href = nativeUrl;
        } else {
          const a = document.createElement("a");
          a.href = waLink;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.click();
        }
      }
    } catch {
      // Error manejado y notificado en useCheckout
    }
  };

  const hasItems = cart && cart.length > 0;

  return (
    <>
      {hasItems && !hideMobileBar && (
        <div className={styles.mobileFloatingBar}>
          {Number(grandTotal || 0) > 0 && (
            <div className={styles.totalContainer}>
              <span className={styles.totalLabel}>Total estimado:</span>
              <strong className={styles.totalAmount}>{formatCurrency(grandTotal)}</strong>
            </div>
          )}
          <button
            type="button"
            className={styles.checkoutActionBtn}
            disabled={isSubmitting}
            onClick={handleCheckoutClick}
          >
            <BsWhatsapp size={18} />
            <span>{isSubmitting ? "Procesando..." : "Completar Pedido"}</span>
          </button>
        </div>
      )}

      <MarketplaceAuthModal
        isOpen={isAuthModalOpen}
        toggle={() => setIsAuthModalOpen((prev) => !prev)}
        onSuccess={handleAuthSuccess}
      />

      <CheckoutAddressModal
        isOpen={isAddressModalOpen}
        isSubmitting={isSubmitting}
        onClose={() => setIsAddressModalOpen(false)}
        addresses={addresses}
        selectedAddressId={selectedAddressId}
        setSelectedAddressId={setSelectedAddressId}
        customAddress={customAddress}
        setCustomAddress={setCustomAddress}
        orderNotes={orderNotes}
        setOrderNotes={setOrderNotes}
        sellers={sellers}
        selectedLine={selectedLine}
        setSelectedLine={setSelectedLine}
        onConfirm={handleConfirmOrder}
      />
    </>
  );
}
