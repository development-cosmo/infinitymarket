/**
 * src/pages/cart/cart.js
 * Página reactiva y moderna del carrito de compras.
 * UI/UX con Resumen del Pedido superior (debajo de Volver al Catálogo) y Lista de Productos a continuación.
 */

import React from "react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { Footer, FooterCart, ListCart, Redes } from "@/components";
import { BasicLayout } from "@/layouts";
import { formatCurrency } from "@/utils/formatters";
import { Button } from "reactstrap";
import { BiArrowBack } from "react-icons/bi";
import { BsBagX, BsWhatsapp } from "react-icons/bs";
import styles from "./cart.module.scss";

export default function CartPage() {
  const { cart, grandTotal } = useCart();
  const hasProducts = Array.isArray(cart) && cart.length > 0;

  const handleCheckout = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("trigger_cart_checkout"));
    }
  };

  return (
    <BasicLayout>
      <Redes />

      <div className={styles.cartPageContainer}>
        {/* Barra superior de navegación */}
        <div className={styles.topNavigation}>
          <Link href="/" className={styles.backLink}>
            <BiArrowBack size={18} />
            <span>Volver al Catálogo</span>
          </Link>

          <div className={styles.pageTitleWrapper}>
            <h1 className={styles.pageTitle}>Mi Carrito</h1>
          </div>
        </div>

        {hasProducts ? (
          <>
            {/* Resumen del Pedido Superior */}
            <div className={styles.summaryCard}>
              <div className={styles.summaryInfo}>
                <div className={styles.titleWithBadge}>
                  <h2 className={styles.summaryTitle}>Resumen del Pedido</h2>
                  <span className={styles.countBadge}>
                    {cart.length} {cart.length === 1 ? "referencia" : "referencias"}
                  </span>
                </div>
                {Number(grandTotal || 0) > 0 && (
                  <div className={styles.totalBlock}>
                    <span className={styles.totalLabel}>Total Estimado</span>
                    <strong className={styles.totalAmount}>
                      {formatCurrency(grandTotal)}
                    </strong>
                  </div>
                )}
              </div>

              <div className={styles.actionBlock}>
                <button
                  type="button"
                  className={styles.checkoutBtn}
                  onClick={handleCheckout}
                >
                  <BsWhatsapp size={22} />
                  <span>Finalizar Pedido vía WhatsApp</span>
                </button>
              </div>
            </div>

            {/* Lista de Productos abajo */}
            <div className={styles.cartListWrapper}>
              <ListCart product={cart} />
            </div>
          </>
        ) : (
          /* Estado Vacío Elegante */
          <div className={styles.emptyCartContainer}>
            <div className={styles.emptyIconCircle}>
              <BsBagX size={44} />
            </div>
            <h2 className={styles.emptyTitle}>Tu carrito de compras está vacío</h2>
            <p className={styles.emptySubtitle}>
              Aún no has agregado productos a tu orden. Explora nuestras líneas de productos y añade lo que necesites a tu pedido.
            </p>
            <Link href="/" passHref legacyBehavior>
              <Button className={styles.exploreBtn}>
                Explorar Catálogo de Productos
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Barra móvil inferior y modales de confirmación */}
      <FooterCart />
      <Footer />
    </BasicLayout>
  );
}
