import React, { useState } from "react";
import { useCart } from "@/hooks/useCart";
import { useProductModal } from "@/contexts/ProductModalContext";
import { useWhatsApp } from "@/hooks/useWhatsApp";
import { toast } from "sonner";

import { AiOutlineHome, AiOutlineShoppingCart } from "react-icons/ai";
import { BsSearch, BsWhatsapp } from "react-icons/bs";
import { CiUser } from "react-icons/ci";

import styles from "./FooterApp.module.scss";
import { BtnLink } from "../Common";
import { Button, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";

const DEFAULT_FOOTER_MESSAGE =
  "Hola, me gustaría obtener más información sobre sus productos.";

function openWhatsAppChat(phoneNumber, message) {
  const cleanPhone = String(phoneNumber || "").replace(/\D/g, "");
  if (!cleanPhone) return;
  const encoded = encodeURIComponent(message || DEFAULT_FOOTER_MESSAGE);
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

export function FooterApp() {
  const { total } = useCart();
  const { openCartModal } = useProductModal();
  const { items = [], seller = [], isLoading } = useWhatsApp();
  const [isOpen2, setIsOpen2] = useState(false);
  const [selectedPhone, setSelectedPhone] = useState(null);

  const toggleModal2 = () => setIsOpen2((prev) => !prev);

  const handleTriggerWhatsApp = () => {
    if (isLoading) return;
    if (!items || items.length === 0) {
      toast.error("No hay asesores de WhatsApp configurados en este momento.");
      return;
    }
    if (items.length === 1) {
      openWhatsAppChat(items[0], DEFAULT_FOOTER_MESSAGE);
      return;
    }
    setSelectedPhone(items[0]);
    setIsOpen2(true);
  };

  const handleConfirmWhatsApp = () => {
    const target = selectedPhone || items[0];
    if (!target) {
      toast.warning("Por favor selecciona un asesor comercial.");
      return;
    }
    openWhatsAppChat(target, DEFAULT_FOOTER_MESSAGE);
    setIsOpen2(false);
  };

  return (
    <div className={styles.btnWhatsapp}>
      <div className={styles.paneluser}>
        <BtnLink link={"/"} title={"HOME"} logo={<AiOutlineHome size={20} />} />

        <BtnLink
          link={"/featured"}
          title={"BUSCAR"}
          logo={<BsSearch size={20} />}
        />

        <Button
          className={styles.whatsapp}
          color="success"
          onClick={handleTriggerWhatsApp}
        >
          <BsWhatsapp size={20} color="#ffffff" />
        </Button>

        <div className={styles.cart}>
          <p>{total}</p>
          <BtnLink
            onClick={openCartModal}
            title={"CART"}
            logo={<AiOutlineShoppingCart size={20} />}
          />
        </div>

        <BtnLink
          link={"/portal"}
          title={"PORTAL"}
          logo={<CiUser size={20} />}
        />
      </div>

      <Modal centered isOpen={isOpen2} toggle={toggleModal2}>
        <ModalHeader style={{ fontWeight: 700, justifyContent: "center" }}>
          Selecciona un asesor
        </ModalHeader>
        <ModalBody>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            {items.map((phone, index) => {
              const isSelected = selectedPhone === phone;
              return (
                <Button
                  key={`footer-wa-${phone}-${index}`}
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
          <Button outline size="sm" color="secondary" onClick={toggleModal2}>
            Cancelar
          </Button>
          <Button size="sm" color="success" onClick={handleConfirmWhatsApp}>
            Enviar mensaje
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
