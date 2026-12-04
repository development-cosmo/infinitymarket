import React from "react";
import { formatCurrency } from "@/utils/formatters";
import { UVA_CONFIG } from "@/config/uvaConfig";
import { toast } from "sonner";
import { BsShare, BsArrowLeft } from "react-icons/bs";
import {
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  FormGroup,
  Input,
} from "reactstrap";

export function QuickOrderModal({
  id,
  code,
  name,
  imageUrl,
  productPrice,
  hasVariants,
  variants,
  selectedVariantId,
  onSelectVariant,
  quantity,
  onDecreaseQty,
  onIncreaseQty,
  onQuantityChange,
  onQuantityBlur,
  isOpen,
  toggle,
  onConfirm,
}) {
  const handleShareProduct = async () => {
    const productSlug = code || String(id);
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/${encodeURIComponent(productSlug)}`
        : "";
    const shareData = {
      title: `${name} | ${UVA_CONFIG.STORE_NAME}`,
      text:
        productPrice > 0
          ? `Mira este producto en ${UVA_CONFIG.STORE_NAME}: ${name} por ${formatCurrency(productPrice)}`
          : `Mira este producto en ${UVA_CONFIG.STORE_NAME}: ${name}`,
      url: shareUrl,
    };

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.warn("Error al compartir:", err);
        }
      }
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("¡Enlace del producto copiado al portapapeles!");
      } catch {
        toast.info(shareUrl);
      }
    }
  };

  return (
    <Modal isOpen={isOpen} toggle={toggle} centered>
      <ModalHeader style={{ fontWeight: 700, justifyContent: "center", textAlign: "center" }}>
        {name}
      </ModalHeader>
      <ModalBody style={{ textAlign: "center" }}>
        <img
          src={imageUrl}
          alt={name}
          style={{
            maxHeight: "220px",
            objectFit: "contain",
            borderRadius: "0.5rem",
            marginBottom: "1rem",
          }}
        />
        {productPrice > 0 && (
          <h4 style={{ color: "#f91477", fontWeight: 700 }}>
            {formatCurrency(productPrice)}
          </h4>
        )}

        {hasVariants && (
          <div style={{ margin: "1rem 0", textAlign: "left" }}>
            <label
              htmlFor={`variant-select-${id}`}
              style={{
                fontSize: "0.85rem",
                fontWeight: 600,
                color: "#475569",
                marginBottom: "0.35rem",
                display: "block",
              }}
            >
              Selecciona la variante:
            </label>
            <Input
              id={`variant-select-${id}`}
              type="select"
              value={selectedVariantId || ""}
              onChange={(e) => onSelectVariant(Number(e.target.value))}
              style={{ fontSize: "0.9rem", fontWeight: 500 }}
            >
              {variants.map((v) => {
                const label =
                  v.name ||
                  (v.attributes ? Object.values(v.attributes).join(" - ") : v.sku);
                const isVarSoldout = Boolean(
                  v.validate_stock && Number(v.actual_stock || 0) <= 0
                );
                const varPrice = Number(v.price || v.retail_catalog_price || productPrice);
                return (
                  <option key={v.id} value={v.id} disabled={isVarSoldout}>
                    {label}
                    {isVarSoldout
                      ? " (Agotado)"
                      : varPrice > 0
                        ? ` (${formatCurrency(varPrice)})`
                        : ""}
                  </option>
                );
              })}
            </Input>
          </div>
        )}

        <p style={{ color: "#6c757d", fontSize: "0.9rem" }}>
          Selecciona la cantidad de unidades que deseas solicitar:
        </p>

        <FormGroup style={{ maxWidth: "160px", margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Button color="secondary" outline size="sm" onClick={onDecreaseQty}>
              -
            </Button>
            <Input
              type="number"
              inputMode="numeric"
              min="1"
              value={quantity}
              onFocus={(e) => e.target.select()}
              onClick={(e) => e.target.select()}
              onChange={onQuantityChange}
              onBlur={onQuantityBlur}
              style={{ textAlign: "center", fontWeight: 700 }}
            />
            <Button color="secondary" outline size="sm" onClick={onIncreaseQty}>
              +
            </Button>
          </div>
        </FormGroup>

        {productPrice > 0 && (
          <div style={{ marginTop: "1rem", fontSize: "0.95rem" }}>
            Total: <strong>{formatCurrency(productPrice * (parseInt(quantity, 10) || 0))}</strong>
          </div>
        )}
      </ModalBody>
      <ModalFooter
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}
      >
        <Button
          color="secondary"
          outline
          onClick={toggle}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontWeight: 600,
          }}
        >
          <BsArrowLeft size={14} />
          Volver
        </Button>

        <div
          style={{
            display: "inline-flex",
            alignItems: "stretch",
            borderRadius: "0.45rem",
            overflow: "hidden",
            boxShadow: "0 2px 6px rgba(0, 0, 0, 0.12)",
          }}
        >
          <button
            type="button"
            onClick={handleShareProduct}
            title="Compartir enlace de este producto"
            aria-label="Compartir"
            style={{
              backgroundColor: "#f3c610",
              border: "none",
              borderRight: "1px solid rgba(54, 64, 75, 0.18)",
              color: "#36404b",
              padding: "0.45rem 0.75rem",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <BsShare size={15} />
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              backgroundColor: "#ffd814",
              border: "none",
              color: "#36404b",
              fontWeight: 700,
              padding: "0.45rem 0.95rem",
              cursor: "pointer",
            }}
          >
            Agregar al Carrito
          </button>
        </div>
      </ModalFooter>
    </Modal>
  );
}
