/**
 * src/components/DetailProduct/DetailProduct.js
 * Vista detallada de producto individual, galería, variantes y asesor comercial.
 * Conexión directa a variables del servidor Django sin intermediarios.
 * Cumple estrictamente con las Reglas de Hooks de React y mejores prácticas de seguridad.
 */

import React, { useState, useMemo } from "react";
import { useWhatsApp, useCart } from "@/hooks";
import { formatCurrency, resolveImageUrl } from "@/utils/formatters";
import { ImageCarousel } from "../ImageCarousel";
import { DetailVariantSelector } from "./DetailVariantSelector";
import { DetailProductModals } from "./DetailProductModals";
import { CardImg } from "reactstrap";
import { BsShare, BsHeart, BsHeartFill, BsArrowLeft } from "react-icons/bs";
import styles from "./DetailProduct.module.scss";
import { toast } from "sonner";

export function DetailProduct(props) {
  const { product, onClose } = props;
  const { addCart, toggleFavorite, isFavorite } = useCart();
  const { generateWhatsAppLink, items, seller, selectedItem, handleItemClick } = useWhatsApp();

  const [selections, setSelections] = useState({});
  const [isOpen, setIsOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const currentProduct = Array.isArray(product) ? product[0] : (product || {});

  const {
    id = 0,
    name = "",
    code = "",
    price = 0,
    description = "",
    image = "",
    images: rawImages = [],
    available_attributes = [],
    variants = [],
  } = currentProduct;

  // Identificar opciones disponibles por atributo
  const attributeOptions = useMemo(() => {
    const map = {};
    for (const v of variants) {
      if (v.attributes) {
        for (const [attr, val] of Object.entries(v.attributes)) {
          if (!map[attr]) map[attr] = new Set();
          map[attr].add(val);
        }
      }
    }
    return Object.fromEntries(
      Object.entries(map).map(([k, set]) => [k, Array.from(set).sort()])
    );
  }, [variants]);

  // Encontrar la variante activa según selecciones
  const activeVariant = useMemo(() => {
    if (variants.length === 0) return null;
    if (available_attributes.length === 0) return variants[0];
    return variants.find((v) =>
      Object.entries(selections).every(([attr, val]) => v.attributes?.[attr] === val)
    ) || null;
  }, [variants, available_attributes, selections]);

  // Determinar si la selección de atributos está completa
  const isSelectionComplete = useMemo(() => {
    if (available_attributes.length === 0) return true;
    return available_attributes.every((attr) => selections[attr]);
  }, [available_attributes, selections]);

  // Precio dinámico
  const displayPrice = useMemo(() => {
    if (activeVariant?.price) return Number(activeVariant.price);
    if (activeVariant?.retail_catalog_price) return Number(activeVariant.retail_catalog_price);
    return Number(price || 0);
  }, [activeVariant, price]);

  // Galería de imágenes (variante activa o producto base)
  const displayImages = useMemo(() => {
    if (activeVariant?.images && activeVariant.images.length > 0) {
      return activeVariant.images.map((img) => (typeof img === "object" ? img.image : img)).filter(Boolean);
    }
    if (Array.isArray(rawImages) && rawImages.length > 0) {
      return rawImages.filter(Boolean);
    }
    if (image) {
      return [image];
    }
    return [];
  }, [activeVariant, rawImages, image]);

  const mainImage = resolveImageUrl(displayImages[0] || image);

  // Validación de stock
  const isSoldout = useMemo(() => {
    if (!activeVariant) return false;
    return Boolean(activeVariant.validate_stock && Number(activeVariant.actual_stock || 0) <= 0);
  }, [activeVariant]);

  // Early return solo DESPUÉS de que todos los hooks han sido ejecutados
  if (!product || (!currentProduct.id && !currentProduct.code)) return null;

  const isFav = isFavorite(currentProduct.id || currentProduct.code);

  const toggleModal = () => setIsOpen((prev) => !prev);
  const toggleContactModal = () => setShowModal((prev) => !prev);

  const handleAddToCart = () => {
    if (!isSelectionComplete) {
      toast.warning("Por favor selecciona todas las características del producto");
      return;
    }
    if (isSoldout) {
      toast.error("Esta combinación de producto está agotada");
      return;
    }
    if (quantity <= 0) {
      toast.warning("Por favor ingrese una cantidad mayor a 0");
      return;
    }

    const attrSummary = Object.entries(selections)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    const displayName = attrSummary ? `${name} (${attrSummary})` : name;

    addCart(
      {
        id: activeVariant?.id || id,
        productId: id,
        code: activeVariant?.sku || code,
        name: displayName,
        price: displayPrice,
        image: mainImage,
        selectedAttributes: selections,
      },
      quantity
    );
    toggleModal();
    if (onClose) onClose();
  };

  const handleOpenWhatsAppModal = () => {
    const attrSummary = Object.entries(selections)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    const itemLabel = attrSummary ? `${name} (${attrSummary})` : name;
    const pricePart = displayPrice > 0 ? ` con precio de *${formatCurrency(displayPrice)}*` : "";
    const message = `¡Hola! Me interesa este producto de su catálogo web: *${itemLabel}* (Ref: ${code})${pricePart}. ¿Está disponible?`;

    const phone = items[selectedItem || 0] || items[0];
    if (phone) {
      const link = generateWhatsAppLink(phone, message);
      window.open(link, "_blank", "noopener,noreferrer");
    } else {
      toggleContactModal();
    }
  };

  const handleSendWhatsApp = () => {
    if (selectedItem === null && items.length > 0) {
      toast.warning("Por favor seleccione un asesor comercial de la lista");
      return;
    }
    const phone = items[selectedItem] || items[0];
    if (!phone) {
      toast.error("No hay número de contacto configurado en este momento");
      return;
    }
    const attrSummary = Object.entries(selections)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    const itemLabel = attrSummary ? `${name} (${attrSummary})` : name;
    const pricePart = displayPrice > 0 ? ` con precio de *${formatCurrency(displayPrice)}*` : "";
    const message = `¡Hola! Me interesa este producto de su catálogo web: *${itemLabel}* (Ref: ${code})${pricePart}. ¿Está disponible?`;
    const link = generateWhatsAppLink(phone, message);
    window.open(link, "_blank", "noopener,noreferrer");
    toggleContactModal();
  };

  const handleShareProduct = async () => {
    const productSlug = code || String(id);
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/${encodeURIComponent(productSlug)}`
        : "";
    const shareData = {
      title: `${name} | Infinity Market`,
      text: displayPrice > 0 ? `Mira este producto en Infinity Market: ${name} por ${formatCurrency(displayPrice)}` : `Mira este producto en Infinity Market: ${name}`,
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
    <div className={styles.detailProduct}>
      <div className={styles.product}>
        <div
          className={styles.imageContainer}
          style={onClose ? { maxWidth: "100%", width: "100%", margin: "0 0 1rem 0", display: "block" } : undefined}
        >
          {/* Botón de acción flotante sobre la imagen: Me gusta */}
          <div className={styles.floatingActions}>
            <button
              type="button"
              onClick={() => toggleFavorite(currentProduct)}
              title={isFav ? "Eliminar de favoritos" : "Guardar en favoritos"}
              aria-label="Me gusta"
              style={{
                pointerEvents: "auto",
                background: "transparent",
                border: "none",
                padding: "0.25rem",
                margin: 0,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "none",
                filter: "drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35))",
                cursor: "pointer",
              }}
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill={isFav ? "#e11d48" : "rgba(255, 255, 255, 0.65)"}
                stroke={isFav ? "#e11d48" : "rgba(15, 23, 42, 0.55)"}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>

          {displayImages.length > 1 ? (
            <ImageCarousel images={displayImages} />
          ) : (
            <CardImg
              src={mainImage}
              alt={name}
              style={
                onClose
                  ? {
                    width: "100%",
                    maxWidth: "100%",
                    maxHeight: "55dvh",
                    borderRadius: 0,
                    objectFit: "cover",
                    display: "block",
                  }
                  : {
                    maxHeight: "380px",
                    width: "auto",
                    maxWidth: "100%",
                    borderRadius: "0.75rem",
                    objectFit: "contain",
                  }
              }
            />
          )}
        </div>

        <div style={onClose ? { padding: "0 1rem 1.25rem" } : undefined}>
          <div className={styles.title}>
            <div className={styles.name}>
              <h5>{name}</h5>
            </div>
            {displayPrice > 0 && (
              <div className={styles.price}>
                <h5 style={{ color: "#f91477", fontWeight: 700, fontSize: "1.3rem" }}>
                  {formatCurrency(displayPrice)}
                </h5>
              </div>
            )}
          </div>

          <DetailVariantSelector
            availableAttributes={available_attributes}
            attributeOptions={attributeOptions}
            selections={selections}
            onSelect={(attrName, option) =>
              setSelections((prev) => ({ ...prev, [attrName]: option }))
            }
          />

          {description && (
            <div className={styles.description}>
              <p>{description}</p>
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: onClose ? "space-between" : "center",
              alignItems: "center",
              width: "100%",
              gap: "0.75rem",
              marginTop: "1.5rem",
            }}
          >
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Volver al catálogo"
                aria-label="Cerrar modal"
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#f8fafc",
                  color: "#334155",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <BsArrowLeft size={18} />
              </button>
            )}
            {/* Botón dual estilo Nucita: Compartir (lado izquierdo) y Agregar al carrito (lado derecho) */}
            <div className={styles.nucitaCartGroup}>
              <button
                type="button"
                className={styles.nucitaShareBtn}
                onClick={handleShareProduct}
                title="Compartir enlace de este producto"
                aria-label="Compartir"
              >
                <BsShare size={16} />
              </button>
              <button
                type="button"
                className={styles.nucitaCartBtn}
                disabled={isSoldout}
                onClick={toggleModal}
              >
                {isSoldout ? "Agotado" : "Agregar al Carrito"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <DetailProductModals
        name={name}
        displayPrice={displayPrice}
        quantity={quantity}
        setQuantity={setQuantity}
        isOpen={isOpen}
        toggleModal={toggleModal}
        onConfirmAddToCart={handleAddToCart}
        showContactModal={showModal}
        toggleContactModal={toggleContactModal}
        seller={seller}
        selectedItem={selectedItem}
        onSelectSeller={handleItemClick}
        onSendWhatsApp={handleSendWhatsApp}
      />
    </div>
  );
}
