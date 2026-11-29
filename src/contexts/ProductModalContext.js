import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import { useRouter } from "next/router";
import { Modal, ModalBody, ModalFooter, Button } from "reactstrap";
import { BsArrowLeft, BsBagX, BsWhatsapp } from "react-icons/bs";
import { DetailProduct } from "@/components/DetailProduct";
import { ListCart } from "@/components/ListCart";
import { FooterCart } from "@/components/FooterCart";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/utils/formatters";

const ProductModalContext = createContext({
  selectedProduct: null,
  openProductModal: () => {},
  closeProductModal: () => {},
  isCartOpen: false,
  openCartModal: () => {},
  closeCartModal: () => {},
});

export function ProductModalProvider({ children }) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { cart, grandTotal, user, syncCartPrices } = useCart();
  const router = useRouter();

  const openProductModal = useCallback((product) => {
    if (!product) return;
    setIsCartOpen(false);
    setSelectedProduct(product);
  }, []);

  const closeProductModal = useCallback(() => {
    setSelectedProduct(null);
  }, []);

  const openCartModal = useCallback(() => {
    setSelectedProduct(null);
    setIsCartOpen(true);
    if (cart && cart.length > 0 && syncCartPrices) {
      syncCartPrices(user?.price_level_id || null, { notify: true });
    }
  }, [cart, syncCartPrices, user?.price_level_id]);

  const closeCartModal = useCallback(() => {
    setIsCartOpen(false);
  }, []);

  // Cerrar automáticamente si el usuario navega a otra ruta
  useEffect(() => {
    const handleRouteChange = () => {
      setSelectedProduct(null);
      setIsCartOpen(false);
    };
    router.events.on("routeChangeStart", handleRouteChange);
    return () => {
      router.events.off("routeChangeStart", handleRouteChange);
    };
  }, [router.events]);

  const hasCartProducts = Array.isArray(cart) && cart.length > 0;

  const handleCartCheckout = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("trigger_cart_checkout"));
    }
  };

  const contextValue = useMemo(
    () => ({
      selectedProduct,
      openProductModal,
      closeProductModal,
      isCartOpen,
      openCartModal,
      closeCartModal,
    }),
    [selectedProduct, openProductModal, closeProductModal, isCartOpen, openCartModal, closeCartModal]
  );

  return (
    <ProductModalContext.Provider value={contextValue}>
      {children}

      {/* Modal Bottom-Sheet de Detalle de Producto */}
      <Modal
        isOpen={Boolean(selectedProduct)}
        toggle={closeProductModal}
        scrollable
        className="product-bottom-sheet-modal product-bottom-sheet-modal--edge"
        contentClassName="border-0 shadow-lg"
      >
        <ModalBody style={{ padding: 0, position: "relative" }}>
          <button
            type="button"
            onClick={closeProductModal}
            aria-label="Cerrar detalle del producto"
            style={{
              position: "absolute",
              top: "8px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 20,
              padding: "4px 12px",
              cursor: "pointer",
              background: "transparent",
              border: "none",
            }}
          >
            <span
              style={{
                display: "block",
                width: "40px",
                height: "4px",
                borderRadius: "999px",
                backgroundColor: "rgba(255, 255, 255, 0.85)",
                boxShadow: "0 1px 4px rgba(0, 0, 0, 0.35)",
              }}
            />
          </button>
          {selectedProduct && (
            <DetailProduct
              key={selectedProduct.id || selectedProduct.code || "detail"}
              product={selectedProduct}
              onClose={closeProductModal}
            />
          )}
        </ModalBody>
      </Modal>

      {/* Modal Pantalla Completa del Carrito de Compras (derecha a izquierda) */}
      <Modal
        isOpen={isCartOpen}
        toggle={closeCartModal}
        scrollable
        className="cart-fullscreen-drawer-modal"
        contentClassName="border-0 shadow-lg"
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.75rem 1rem",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
          }}
        >
          <button
            type="button"
            onClick={closeCartModal}
            title="Volver al catálogo"
            aria-label="Cerrar carrito"
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              border: "1px solid #cbd5e1",
              backgroundColor: "#f8fafc",
              color: "#334155",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <BsArrowLeft size={17} />
          </button>

          <div style={{ textAlign: "center" }}>
            <h5 style={{ margin: 0, fontWeight: 800, color: "#1e293b", fontSize: "1.05rem" }}>
              Mi Carrito
            </h5>
            {hasCartProducts && (
              <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>
                {cart.length} {cart.length === 1 ? "referencia" : "referencias"}
              </span>
            )}
          </div>

          <div style={{ width: "38px" }} />
        </div>

        <ModalBody style={{ padding: "0.75rem 1rem 1rem", backgroundColor: "#f8fafc" }}>
          {hasCartProducts ? (
            <ListCart product={cart} />
          ) : (
            <div style={{ textAlign: "center", padding: "2rem 1rem" }}>
              <div
                style={{
                  width: "72px",
                  height: "72px",
                  borderRadius: "50%",
                  backgroundColor: "#f1f5f9",
                  color: "#94a3b8",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "1rem",
                }}
              >
                <BsBagX size={34} />
              </div>
              <h5 style={{ fontWeight: 800, color: "#1e293b", marginBottom: "0.4rem" }}>
                Tu carrito está vacío
              </h5>
              <p style={{ fontSize: "0.9rem", color: "#64748b", marginBottom: "1.25rem" }}>
                Explora el catálogo y agrega los productos que necesites a tu pedido.
              </p>
              <Button
                color="primary"
                onClick={closeCartModal}
                style={{
                  borderRadius: "10px",
                  fontWeight: 700,
                  padding: "0.6rem 1.4rem",
                }}
              >
                Explorar Catálogo
              </Button>
            </div>
          )}
        </ModalBody>

        {hasCartProducts && (
          <ModalFooter
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              padding: "0.75rem 1rem",
              backgroundColor: "#ffffff",
              borderTop: "1px solid #e2e8f0",
              boxShadow: "0 -4px 12px rgba(15, 23, 42, 0.06)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
              <span style={{ fontSize: "0.75rem", color: "#64748b", fontWeight: 600 }}>
                Total estimado:
              </span>
              <strong style={{ fontSize: "1.15rem", color: "#1e293b", fontWeight: 800 }}>
                {formatCurrency(grandTotal)}
              </strong>
            </div>

            <button
              type="button"
              onClick={handleCartCheckout}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.45rem",
                backgroundColor: "#16a34a",
                color: "#ffffff",
                border: "none",
                borderRadius: "10px",
                padding: "0.65rem 1.1rem",
                fontWeight: 700,
                fontSize: "0.92rem",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              <BsWhatsapp size={18} />
              <span>Completar Pedido</span>
            </button>
          </ModalFooter>
        )}
      </Modal>

      {isCartOpen && <FooterCart hideMobileBar onOrderComplete={closeCartModal} />}
    </ProductModalContext.Provider>
  );
}

export function useProductModal() {
  return useContext(ProductModalContext);
}
