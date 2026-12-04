/**
 * src/components/ListProducts/Available/Available.js
 * Tarjeta de producto individual del catálogo.
 * Conexión directa a variables del servidor sin intermediarios.
 * Cumple estrictamente con las Reglas de Hooks de React.
 */

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { useProductModal } from "@/contexts/ProductModalContext";
import { formatCurrency, resolveImageUrl, handleImageError } from "@/utils/formatters";
import { toast } from "sonner";
import { Button } from "reactstrap";
import { BsHeart, BsHeartFill } from "react-icons/bs";
import { QuickOrderModal } from "./QuickOrderModal";
import styles from "./Available.module.scss";

export function Available({ product }) {
  const { addCart, toggleFavorite, isFavorite } = useCart();
  const { openProductModal } = useProductModal();
  const [isOpen, setIsOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState(null);

  const { id = 0, code = "", name = "", price = 0, image = "", variants = [] } = product || {};
  const hasVariants = Array.isArray(variants) && variants.length > 1;

  // Variante seleccionada en el modal rápido
  const activeVariant = useMemo(() => {
    if (!variants || variants.length === 0) return null;
    if (selectedVariantId) {
      return variants.find((v) => String(v.id) === String(selectedVariantId)) || variants[0];
    }
    return variants[0];
  }, [variants, selectedVariantId]);

  const productPrice = Number(activeVariant?.price || activeVariant?.retail_catalog_price || price || 0);
  const imageUrl = resolveImageUrl(activeVariant?.image || image);
  const productSlug = code || String(id);

  // Validación de stock: ejecutado incondicionalmente respetando Rules of Hooks
  const isSoldout = useMemo(() => {
    if (!variants || variants.length === 0) return false;
    return variants.every(
      (v) => v.validate_stock && Number(v.actual_stock || 0) <= 0
    );
  }, [variants]);

  if (!product) return null;

  const isFav = isFavorite(id || code);

  const handleToggleFavorite = (e) => {
    e.stopPropagation();
    toggleFavorite({
      id: id || code,
      code,
      name,
      price: productPrice,
      image: imageUrl || image,
      variants,
    });
  };

  const toggleModal = () => {
    if (isSoldout) return;
    setIsOpen((prev) => !prev);
    setQuantity(1);
    if (variants && variants.length > 0) {
      setSelectedVariantId(variants[0].id);
    }
  };

  const handleAddToCart = () => {
    const parsedQty = parseInt(quantity, 10);
    if (isNaN(parsedQty) || parsedQty <= 0) {
      toast.warning("Por favor ingrese una cantidad mayor a 0");
      return;
    }

    const targetVariant = activeVariant || variants?.[0];
    const isTargetSoldout = Boolean(targetVariant?.validate_stock && Number(targetVariant.actual_stock || 0) <= 0);

    if (isTargetSoldout) {
      toast.error("La variante seleccionada está agotada");
      return;
    }

    const displayName = targetVariant?.name || (targetVariant?.attributes ? `${name} (${Object.values(targetVariant.attributes).join(", ")})` : name);

    addCart(
      {
        id: targetVariant?.id || id,
        productId: id,
        code: targetVariant?.sku || code,
        name: displayName,
        price: productPrice,
        image: imageUrl || image,
      },
      parsedQty
    );
    toggleModal();
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;
    if (raw === "") {
      setQuantity("");
      return;
    }
    const value = parseInt(raw, 10);
    if (!isNaN(value) && value >= 0) {
      setQuantity(value);
    }
  };

  const handleQuantityBlur = () => {
    const value = parseInt(quantity, 10);
    if (isNaN(value) || value < 1) {
      setQuantity(1);
    }
  };

  return (
    <div className={styles.list__product}>
      {isSoldout && <span className={styles.badgeSoldout}>Agotado</span>}

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          handleToggleFavorite(e);
        }}
        aria-label={isFav ? "Quitar de favoritos" : "Agregar a favoritos"}
        title={isFav ? "Quitar de favoritos" : "Agregar a favoritos"}
        style={{
          position: "absolute",
          top: isSoldout ? "2.3rem" : "0.45rem",
          right: "0.45rem",
          zIndex: 2,
          width: "auto",
          height: "auto",
          padding: "0.2rem",
          margin: 0,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          border: "none",
          background: "transparent",
          boxShadow: "none",
          filter: "drop-shadow(0 1px 2px rgba(0, 0, 0, 0.35))",
          cursor: "pointer",
        }}
      >
        <svg
          width="22"
          height="22"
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

      <Link
        href={`/${productSlug}`}
        onClick={(e) => {
          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
            e.preventDefault();
            openProductModal(product);
          }
        }}
      >
        <div className={styles.imageWrapper}>
          <img
            alt={name}
            src={imageUrl}
            loading="lazy"
            decoding="async"
            onError={handleImageError}
          />
        </div>
      </Link>

      <button
        type="button"
        style={{
          padding: "0.5rem 0.5rem 0.25rem",
          cursor: "pointer",
          background: "transparent",
          border: "none",
          width: "100%",
          textAlign: "inherit",
        }}
        onClick={() => openProductModal(product)}
      >
        <h5 title={name}>{name}</h5>
        {productPrice > 0 && (
          <div className={styles.price}>
            <label>{formatCurrency(productPrice)}</label>
          </div>
        )}
      </button>

      <Button
        onClick={toggleModal}
        disabled={isSoldout}
        style={{
          width: "92%",
          backgroundColor: isSoldout ? "#9ca3af" : "#ffd814",
          color: isSoldout ? "#ffffff" : "#36404b",
          border: "none",
          borderRadius: "0.45rem",
          boxShadow: "0 3px 8px rgba(0, 0, 0, 0.16)",
          margin: "auto auto 0.55rem auto",
          fontWeight: 700,
          cursor: isSoldout ? "not-allowed" : "pointer",
        }}
      >
        {isSoldout ? "Agotado" : "Pedir"}
      </Button>

      <QuickOrderModal
        id={id}
        code={code}
        name={name}
        imageUrl={imageUrl}
        productPrice={productPrice}
        hasVariants={hasVariants}
        variants={variants}
        selectedVariantId={selectedVariantId}
        onSelectVariant={setSelectedVariantId}
        quantity={quantity}
        onDecreaseQty={() => setQuantity((q) => Math.max(1, (parseInt(q, 10) || 1) - 1))}
        onIncreaseQty={() => setQuantity((q) => (parseInt(q, 10) || 0) + 1)}
        onQuantityChange={handleQuantityChange}
        onQuantityBlur={handleQuantityBlur}
        isOpen={isOpen}
        toggle={toggleModal}
        onConfirm={handleAddToCart}
      />
    </div>
  );
}
