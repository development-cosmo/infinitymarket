/**
 * src/hooks/useCheckout.js
 * Hook oficial para orquestar la finalización de compra, selección de direcciones
 * registradas en el ERP y persistencia de pedidos con seguridad Zero-Trust.
 */

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { marketplaceService } from "@/api/marketplaceService";
import { useCart } from "./useCart";
import { orderKeys } from "./useOrders";
import { formatCurrency } from "@/utils/formatters";
import { toast } from "sonner";

export const checkoutKeys = {
  addresses: ["customer-addresses"],
};

export function useCheckout() {
  const queryClient = useQueryClient();
  const { cart, deleteAllCart, isAuthenticated, user, grandTotal } = useCart();

  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [customAddress, setCustomAddress] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [lastOrder, setLastOrder] = useState(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // Consulta reactiva de direcciones de entrega registradas en el ERP
  const { data: serverAddresses = [], isLoading: isLoadingAddresses } = useQuery({
    queryKey: checkoutKeys.addresses,
    queryFn: async () => {
      try {
        const res = await marketplaceService.getAddresses();
        return Array.isArray(res) ? res : [];
      } catch (err) {
        console.warn("[Checkout] No se pudieron cargar direcciones del servidor:", err);
        return [];
      }
    },
    enabled: Boolean(isAuthenticated),
    staleTime: 1000 * 60 * 5, // 5 minutos
  });

  // Lista unificada de sucursales/direcciones del cliente canónica
  const addresses = useMemo(() => {
    if (serverAddresses.length > 0) return serverAddresses;
    if (user?.branches && Array.isArray(user.branches)) return user.branches;
    if (user?.address) {
      return [{ id: "default", address: user.address, city_name: user.city_name || "" }];
    }
    return [];
  }, [serverAddresses, user]);

  // Mutación para agregar nueva dirección al ERP
  const addAddressMutation = useMutation({
    mutationFn: (addressData) => marketplaceService.createAddress(addressData),
    onSuccess: (newAddress) => {
      queryClient.invalidateQueries({ queryKey: checkoutKeys.addresses });
      if (newAddress?.id) setSelectedAddressId(newAddress.id);
    },
    onError: (err) => {
      const errorMsg =
        err?.data?.detail ||
        err?.data?.message ||
        err?.data?.error ||
        err?.message ||
        "Error al registrar la dirección.";
      console.error("[useCheckout] Error agregando dirección:", err);
      toast.error(typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg));
    },
  });

  // Mutación para crear pedido Zero-Trust
  const submitOrderMutation = useMutation({
    mutationFn: async ({ deliveryAddress, notes, customerBranchId }) => {
      if (!cart || cart.length === 0) {
        throw new Error("El carrito está vacío");
      }

      const customerId = user?.id;
      const today = new Date().toISOString().split("T")[0];

      const lines = cart.map((item) => ({
        variant: item.id || null,
        quantity: Number(item.quantity) || 1,
        unit_price: Number(item.price || 0),
        description: item.name,
      }));

      const payload = {
        customer: customerId || null,
        date: today,
        lines,
        delivery_address: deliveryAddress || "",
        notes: notes || "Pedido web catálogo",
      };

      if (customerBranchId && customerBranchId !== "default") {
        payload.customer_branch = customerBranchId;
      }

      return await marketplaceService.createOrder(payload);
    },
    onSuccess: (orderData) => {
      setLastOrder(orderData);
      deleteAllCart();
      queryClient.invalidateQueries({ queryKey: orderKeys.all, exact: false });
      queryClient.refetchQueries({ queryKey: orderKeys.all, type: "active" });
    },
    onError: (err) => {
      console.error("[Checkout] Error creando pedido:", err);
      let errorMsg = "Error al procesar el pedido.";
      if (err?.data?.details && typeof err.data.details === "object") {
        errorMsg = Object.entries(err.data.details)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join(" | ");
      } else if (err?.data?.detail) {
        errorMsg = err.data.detail;
      } else if (err?.data?.message) {
        errorMsg = err.data.message;
      } else if (err?.message) {
        errorMsg = err.message;
      }
      toast.error(errorMsg);
    },
  });

  // Generador de enlace de WhatsApp
  const buildWhatsAppLink = (orderData, targetPhone) => {
    const cleanPhone = String(targetPhone || "").replace(/\D/g, "");
    if (!cleanPhone) return null;
    const consecutive = orderData?.display_number || orderData?.consecutive || String(orderData?.id || "N/A");
    const orderTotal = Number(orderData?.total ?? grandTotal ?? 0);
    const totalPart = orderTotal > 0 ? ` por un valor total de *${formatCurrency(orderTotal)}*` : " (pendiente de cotización)";
    const clientName = user
      ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
      : "Cliente";
    const doc = user?.id_number || "";
    const addr = orderData?.delivery_address || customAddress || user?.address || "";

    const message = `¡Hola! Acabo de registrar mi pedido en el catálogo web con el consecutivo: *No. ${consecutive}*${totalPart}.

Cliente: *${clientName}* (Doc/NIT: ${doc})
Dirección de despacho: *${addr}*

Quedo atento(a) a la confirmación del despacho. ¡Muchas gracias!`;

    const encoded = encodeURIComponent(message);
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  };

  return {
    cart,
    grandTotal,
    addresses,
    isLoadingAddresses,
    selectedAddressId,
    setSelectedAddressId,
    customAddress,
    setCustomAddress,
    orderNotes,
    setOrderNotes,
    lastOrder,
    isSuccessModalOpen,
    setIsSuccessModalOpen,
    isSubmitting: submitOrderMutation.isPending,
    submitOrder: submitOrderMutation.mutateAsync,
    addAddress: addAddressMutation.mutateAsync,
    isAddingAddress: addAddressMutation.isPending,
    buildWhatsAppLink,
  };
}
