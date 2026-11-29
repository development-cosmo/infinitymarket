/**
 * src/hooks/useWhatsApp.js
 * Hook reactivo para WhatsApp y asesores comerciales.
 */

import { useState } from "react";
import { useSellers } from "./useSellers";

export function useWhatsApp() {
  const [selectedItem, setSelectedItem] = useState(null);
  const { phoneNumbers, names, sellers, isLoading } = useSellers();

  const handleItemClick = (phoneOrIndex) => {
    setSelectedItem(phoneOrIndex);
  };

  const generateWhatsAppLink = (phoneNumber, message) => {
    const cleanPhone = String(phoneNumber || "").replace(/\D/g, "");
    const encoded = encodeURIComponent(message || "");
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  };

  return {
    items: phoneNumbers,
    seller: names,
    sellers,
    isLoading,
    selectedItem,
    handleItemClick,
    generateWhatsAppLink,
  };
}
