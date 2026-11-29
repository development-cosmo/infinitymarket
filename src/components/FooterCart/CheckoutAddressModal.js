import React from "react";
import {
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  FormGroup,
  Label,
  Input,
} from "reactstrap";
import { BsGeoAlt, BsCheckCircleFill, BsWhatsapp } from "react-icons/bs";

export function CheckoutAddressModal({
  isOpen,
  isSubmitting,
  onClose,
  addresses,
  selectedAddressId,
  setSelectedAddressId,
  customAddress,
  setCustomAddress,
  orderNotes,
  setOrderNotes,
  sellers = [],
  selectedLine,
  setSelectedLine,
  onConfirm,
}) {
  return (
    <Modal isOpen={isOpen} toggle={() => !isSubmitting && onClose()} centered size="md">
      <ModalHeader
        toggle={() => !isSubmitting && onClose()}
        style={{ color: "#1e293b", fontWeight: 700 }}
      >
        Confirmación de Despacho
      </ModalHeader>
      <ModalBody style={{ padding: "1.25rem" }}>
        <p style={{ fontSize: "0.9rem", color: "#64748b", marginBottom: "1rem" }}>
          Selecciona la dirección para la entrega de tu pedido o ingresa una nueva indicación:
        </p>

        {addresses && addresses.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", marginBottom: "1rem" }}>
            {addresses.map((addr) => {
              const isSelected = selectedAddressId === addr.id;
              return (
                <button
                  type="button"
                  key={addr.id}
                  onClick={() => setSelectedAddressId(addr.id)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    border: isSelected ? "2px solid #4f46e5" : "1px solid #e2e8f0",
                    backgroundColor: isSelected ? "#f5f3ff" : "#ffffff",
                    borderRadius: "10px",
                    padding: "0.75rem 1rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    transition: "border-color 0.15s ease, background-color 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <BsGeoAlt size={18} color={isSelected ? "#4f46e5" : "#94a3b8"} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "#1e293b" }}>
                        {addr.branch_name
                          ? `${addr.branch_name} - ${addr.address}`
                          : addr.address || addr.name || "Dirección Registrada"}
                      </div>
                      {addr.city_name && (
                        <small style={{ color: "#64748b" }}>{addr.city_name}</small>
                      )}
                    </div>
                  </div>
                  {isSelected && <BsCheckCircleFill size={18} color="#4f46e5" />}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedAddressId("custom")}
              style={{
                width: "100%",
                textAlign: "left",
                border: selectedAddressId === "custom" ? "2px solid #4f46e5" : "1px dashed #cbd5e1",
                backgroundColor: selectedAddressId === "custom" ? "#f5f3ff" : "#fafafa",
                borderRadius: "10px",
                padding: "0.65rem 1rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#475569" }}>
                + Ingresar otra dirección
              </span>
              {selectedAddressId === "custom" && <BsCheckCircleFill size={16} color="#4f46e5" />}
            </button>
          </div>
        )}

        {(selectedAddressId === "custom" || addresses.length === 0) && (
          <FormGroup style={{ marginBottom: "1rem" }}>
            <Label style={{ fontWeight: 600, fontSize: "0.85rem", color: "#334155" }}>
              Dirección de Entrega
            </Label>
            <Input
              type="text"
              value={customAddress}
              onChange={(e) => setCustomAddress(e.target.value)}
              placeholder="Ej: Calle 35 # 14-22, Bucaramanga"
              style={{ borderRadius: "8px", borderColor: "#cbd5e1" }}
            />
          </FormGroup>
        )}

        {sellers.length > 0 && (
          <div style={{ marginBottom: "1rem" }}>
            <Label style={{ fontWeight: 600, fontSize: "0.85rem", color: "#334155", display: "block", marginBottom: "0.5rem" }}>
              Línea de WhatsApp para enviar tu pedido
            </Label>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {sellers.map((s) => {
                const phone = s.phone_number;
                const isSelected = selectedLine === phone;
                return (
                  <button
                    type="button"
                    key={s.id ? `wa-${s.id}` : `wa-${phone}`}
                    onClick={() => setSelectedLine(phone)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      border: isSelected ? "2px solid #16a34a" : "1px solid #e2e8f0",
                      backgroundColor: isSelected ? "#f0fdf4" : "#ffffff",
                      borderRadius: "10px",
                      padding: "0.65rem 0.9rem",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                      <BsWhatsapp size={18} color="#16a34a" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "#1e293b" }}>
                          {s.name || "Asesor Comercial"}
                        </div>
                        <small style={{ color: "#64748b" }}>{phone}</small>
                      </div>
                    </div>
                    {isSelected && <BsCheckCircleFill size={17} color="#16a34a" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <FormGroup>
          <Label style={{ fontWeight: 600, fontSize: "0.85rem", color: "#334155" }}>
            Notas o Instrucciones Especiales
          </Label>
          <Input
            type="textarea"
            rows={2}
            value={orderNotes}
            onChange={(e) => setOrderNotes(e.target.value)}
            placeholder="Ej: Entregar en horario de oficina o llamar antes de llegar"
            style={{ borderRadius: "8px", borderColor: "#cbd5e1" }}
          />
        </FormGroup>
      </ModalBody>
      <ModalFooter style={{ justifyContent: "space-between", borderTop: "1px solid #f1f5f9" }}>
        <Button
          outline
          size="sm"
          color="secondary"
          disabled={isSubmitting}
          onClick={onClose}
          style={{ borderRadius: "8px" }}
        >
          Cancelar
        </Button>
        <Button
          color="primary"
          disabled={isSubmitting}
          onClick={onConfirm}
          style={{
            fontWeight: 700,
            borderRadius: "8px",
            backgroundColor: "#4f46e5",
            borderColor: "#4f46e5",
          }}
        >
          {isSubmitting ? "Registrando Pedido..." : "Confirmar y Continuar"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
