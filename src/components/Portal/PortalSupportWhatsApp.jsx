/**
 * src/components/Portal/PortalSupportWhatsApp.jsx
 * Botón de soporte por WhatsApp en el Portal del Cliente.
 * Carga dinámicamente los asesores activos del ERP (useWhatsApp)
 * sin números quemados y evita pestañas duplicadas en móvil.
 */

import React, { useState } from "react";
import { Button, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";
import { BsWhatsapp } from "react-icons/bs";
import { toast } from "sonner";
import { useWhatsApp } from "@/hooks/useWhatsApp";

const DEFAULT_MESSAGE = "Hola, necesito asesoría con mis pedidos.";

function openWhatsAppChat(phoneNumber, message) {
  const cleanPhone = String(phoneNumber || "").replace(/\D/g, "");
  if (!cleanPhone) return;
  const encoded = encodeURIComponent(message || DEFAULT_MESSAGE);
  const isMobile =
    typeof navigator !== "undefined" &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  if (isMobile) {
    window.location.href = `whatsapp://send?phone=${cleanPhone}&text=${encoded}`;
    return;
  }

  const anchor = document.createElement("a");
  anchor.href = `https://wa.me/${cleanPhone}?text=${encoded}`;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function PortalSupportWhatsApp({ message = DEFAULT_MESSAGE }) {
  const { items = [], seller = [], isLoading } = useWhatsApp();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPhone, setSelectedPhone] = useState(null);

  const toggle = () => setIsOpen((prev) => !prev);

  const handleTrigger = () => {
    if (isLoading) return;
    if (!items || items.length === 0) {
      toast.error("No hay asesores de WhatsApp configurados en este momento.");
      return;
    }
    if (items.length === 1) {
      openWhatsAppChat(items[0], message);
      return;
    }
    setSelectedPhone(items[0]);
    setIsOpen(true);
  };

  const handleConfirm = () => {
    const target = selectedPhone || items[0];
    if (!target) {
      toast.warning("Por favor selecciona un asesor comercial.");
      return;
    }
    openWhatsAppChat(target, message);
    setIsOpen(false);
  };

  return (
    <>
      <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
        <p style={{ fontSize: "0.85rem", color: "#94a3b8", marginBottom: "0.4rem" }}>
          ¿Tienes dudas sobre un despacho o documento? Escríbenos a soporte
        </p>
        <button
          type="button"
          onClick={handleTrigger}
          disabled={isLoading}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: "#16a34a",
            fontWeight: "bold",
            background: "transparent",
            border: "none",
            cursor: isLoading ? "wait" : "pointer",
            padding: "0.25rem 0.5rem",
            fontSize: "0.95rem",
          }}
        >
          <BsWhatsapp size={18} />
          Contactar por WhatsApp
        </button>
      </div>

      <Modal centered isOpen={isOpen} toggle={toggle}>
        <ModalHeader style={{ fontWeight: 700, justifyContent: "center" }}>
          Selecciona un asesor
        </ModalHeader>
        <ModalBody>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {items.map((phone, index) => {
              const isSelected = selectedPhone === phone;
              return (
                <Button
                  key={`portal-wa-${phone}-${index}`}
                  color="success"
                  outline={!isSelected}
                  onClick={() => setSelectedPhone(phone)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    gap: "0.65rem",
                    padding: "0.65rem 0.9rem",
                    fontWeight: 600,
                    textAlign: "left",
                  }}
                >
                  <BsWhatsapp size={20} />
                  <span>{seller[index] || `Línea ${index + 1}`}</span>
                </Button>
              );
            })}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button outline size="sm" color="secondary" onClick={toggle}>
            Cancelar
          </Button>
          <Button size="sm" color="success" onClick={handleConfirm}>
            Enviar mensaje
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
