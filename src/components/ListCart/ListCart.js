/**
 * src/components/ListCart/ListCart.js
 * Lista reactiva y moderna de productos en el carrito de compras.
 * UI/UX con tarjetas limpias, steppers accesibles y subtotales por producto.
 */

import React from "react";
import { useCart } from "@/hooks/useCart";
import { formatCurrency, resolveImageUrl, handleImageError } from "@/utils/formatters";
import { BsTrash3 } from "react-icons/bs";
import { BiMinus, BiPlus } from "react-icons/bi";
import styles from "./ListCart.module.scss";

export function ListCart(props) {
  const { product = [] } = props;
  const { decreaseQuantity, increaseQuantity, deleteCart, deleteAllCart } = useCart();

  const productList = Array.isArray(product) ? product : [];

  const handleClearAll = () => {
    if (window.confirm("¿Estás seguro de que deseas vaciar todos los productos del carrito?")) {
      deleteAllCart();
    }
  };

  return (
    <div className={styles.cartListContainer}>
      <div className={styles.itemsList}>
        {productList.map((item, index) => {
          const itemKey = item.id ? `cart-${item.id}` : `cart-${item.code || item.name}`;
          const itemName = item.name || "Producto sin nombre";
          const itemPrice = Number(item.price || 0);
          const imageUrl = resolveImageUrl(item.image);
          const qty = Number(item.quantity || 1);
          const targetId = item.id || item.code;
          const lineTotal = itemPrice * qty;
          const itemCode = item.code || item.sku || null;

          return (
            <div key={itemKey} className={styles.itemCard}>
              {/* Sección superior: Imagen a la izquierda, Código, Nombre y Eliminar a la derecha */}
              <div className={styles.itemTopSection}>
                <div className={styles.imageWrapper}>
                  <img
                    alt={itemName}
                    src={imageUrl}
                    className={styles.productImage}
                    onError={handleImageError}
                  />
                </div>

                <div className={styles.itemTopDetails}>
                  <div className={styles.itemHeaderRow}>
                    {itemCode ? (
                      <span className={styles.skuBadge}>
                        CÓDIGO: {itemCode}
                      </span>
                    ) : <span />}

                    <button
                      type="button"
                      className={styles.deleteBtn}
                      aria-label={`Eliminar ${itemName} del carrito`}
                      onClick={() => deleteCart(targetId)}
                      title="Eliminar producto"
                    >
                      <BsTrash3 size={15} />
                    </button>
                  </div>

                  <h3 className={styles.productName} title={itemName}>
                    {itemName}
                  </h3>
                </div>
              </div>

              {/* Fila inferior al 100% de ancho del card: Precio (izq), Cantidad (centro), Subtotal (der) */}
              <div className={styles.itemBottomRow}>
                <div className={styles.unitPriceCol} style={{ display: "flex", alignItems: "baseline", gap: "0.35rem", flexWrap: "wrap" }}>
                  {itemPrice > 0 && (
                    <strong className={styles.unitPriceValue}>
                      {formatCurrency(itemPrice)}
                    </strong>
                  )}
                  {Number(item.previousPrice) > 0 && Number(item.previousPrice) !== itemPrice && (
                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: "#94a3b8",
                        textDecoration: "line-through",
                        fontWeight: 500,
                      }}
                    >
                      {formatCurrency(Number(item.previousPrice))}
                    </span>
                  )}
                </div>

                <div className={styles.stepperCol}>
                  <div className={styles.stepper}>
                    <button
                      type="button"
                      className={styles.stepperBtn}
                      aria-label={`Disminuir cantidad de ${itemName}`}
                      onClick={() => decreaseQuantity(targetId)}
                      disabled={qty <= 1}
                    >
                      <BiMinus size={14} />
                    </button>
                    <span className={styles.stepperValue}>{qty}</span>
                    <button
                      type="button"
                      className={styles.stepperBtn}
                      aria-label={`Aumentar cantidad de ${itemName}`}
                      onClick={() => increaseQuantity(targetId)}
                    >
                      <BiPlus size={14} />
                    </button>
                  </div>
                </div>

                <div className={styles.lineTotalCol}>
                  {lineTotal > 0 && (
                    <strong className={styles.lineTotalValue}>
                      {formatCurrency(lineTotal)}
                    </strong>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {productList.length > 0 && (
        <div className={styles.cartListFooter}>
          <div>
            <h3 className={styles.sectionTitle}>Productos Seleccionados</h3>
            <span className={styles.itemCount}>
              {productList.length} {productList.length === 1 ? "referencia" : "referencias"}
            </span>
          </div>

          <button
            type="button"
            className={styles.clearCartBtn}
            onClick={handleClearAll}
            title="Vaciar todo el carrito"
          >
            <BsTrash3 size={14} />
            <span>Vaciar Carrito</span>
          </button>
        </div>
      )}
    </div>
  );
}
