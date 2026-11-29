import React from "react";
import { formatCurrency } from "@/utils/formatters";
import {
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  FormGroup,
  Input,
} from "reactstrap";
import { BsWhatsapp } from "react-icons/bs";

export function DetailProductModals({
  name,
  displayPrice,
  quantity,
  setQuantity,
  isOpen,
  toggleModal,
  onConfirmAddToCart,
  showContactModal,
  toggleContactModal,
  seller,
  selectedItem,
  onSelectSeller,
  onSendWhatsApp,
}) {
  return (
    <>
      <Modal isOpen={isOpen} toggle={toggleModal} centered>
        <ModalHeader style={{ fontWeight: 700, justifyContent: "center", textAlign: "center" }}>
          {name}
        </ModalHeader>
        <ModalBody style={{ textAlign: "center" }}>
          <p style={{ color: "#6c757d" }}>
            Indica cuántas unidades deseas solicitar:
          </p>
          <FormGroup style={{ maxWidth: "160px", margin: "1rem auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Button
                color="secondary"
                outline
                size="sm"
                onClick={() => setQuantity((q) => Math.max(1, (parseInt(q, 10) || 1) - 1))}
              >
                -
              </Button>
              <Input
                type="number"
                inputMode="numeric"
                min="1"
                value={quantity}
                onFocus={(e) => e.target.select()}
                onClick={(e) => e.target.select()}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === "") {
                    setQuantity("");
                    return;
                  }
                  const val = parseInt(raw, 10);
                  if (!isNaN(val) && val >= 0) setQuantity(val);
                }}
                onBlur={() => {
                  const val = parseInt(quantity, 10);
                  if (isNaN(val) || val < 1) setQuantity(1);
                }}
                style={{ textAlign: "center", fontWeight: 700 }}
              />
              <Button
                color="secondary"
                outline
                size="sm"
                onClick={() => setQuantity((q) => (parseInt(q, 10) || 0) + 1)}
              >
                +
              </Button>
            </div>
          </FormGroup>
          {displayPrice > 0 && (
            <div style={{ fontSize: "1.1rem" }}>
              Total: <strong>{formatCurrency(displayPrice * (parseInt(quantity, 10) || 0))}</strong>
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" outline onClick={toggleModal}>
            Cancelar
          </Button>
          <Button
            onClick={onConfirmAddToCart}
            style={{
              backgroundColor: "#ffd814",
              borderColor: "#ffd814",
              color: "#36404b",
              fontWeight: 700,
            }}
          >
            Confirmar
          </Button>
        </ModalFooter>
      </Modal>

      <Modal isOpen={showContactModal} toggle={toggleContactModal} centered>
        <ModalHeader
          toggle={toggleContactModal}
          style={{ color: "green", fontWeight: 700 }}
        >
          <BsWhatsapp size={20} style={{ marginRight: "0.5rem" }} />
          Contactar un Asesor
        </ModalHeader>
        <ModalBody>
          <p style={{ fontSize: "0.95rem" }}>
            Selecciona el asesor comercial con quien deseas comunicarte:
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {seller && seller.length > 0 ? (
              seller.map((sellerName, index) => (
                <Button
                  key={sellerName}
                  color={selectedItem === index ? "success" : "light"}
                  onClick={() => onSelectSeller(index)}
                  style={{
                    textAlign: "left",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 600,
                  }}
                >
                  <span>{sellerName}</span>
                  <BsWhatsapp size={16} />
                </Button>
              ))
            ) : (
              <p style={{ color: "#6c757d", fontSize: "0.9rem" }}>
                Conectando con la línea principal de atención al cliente...
              </p>
            )}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" outline onClick={toggleContactModal}>
            Cerrar
          </Button>
          <Button
            color="success"
            onClick={onSendWhatsApp}
            style={{ fontWeight: 700 }}
          >
            Abrir WhatsApp
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
