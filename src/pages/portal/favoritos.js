import React, { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BasicLayout } from "@/layouts";
import { Footer, FooterApp, Redes } from "@/components";
import { useCart } from "@/hooks/useCart";
import { useProductModal } from "@/contexts/ProductModalContext";
import { marketplaceService } from "@/api/marketplaceService";
import { formatCurrency, resolveImageUrl, handleImageError } from "@/utils/formatters";
import { Button, Badge, Spinner } from "reactstrap";
import { BsArrowLeft, BsHeart, BsHeartFill, BsTrash } from "react-icons/bs";

function isProductSoldout(product) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (variants.length === 0) return false;
  return variants.every(
    (v) => v.validate_stock && Number(v.actual_stock || 0) <= 0
  );
}

export default function PortalFavoritesPage() {
  const { favorites, toggleFavorite, user } = useCart();
  const { openProductModal } = useProductModal();

  const favList = Array.isArray(favorites) ? favorites : [];
  const favKey = useMemo(
    () => favList.map((f) => String(f.code || f.id)).join(","),
    [favList]
  );

  // Sincronización en vivo con el ERP (reacciona a WS STOCK_BATCH_DELTA, CATALOG_UPDATE y cambios de precio)
  const { data: liveMap = {}, isLoading } = useQuery({
    queryKey: ["portal-favorites-live", favKey, user?.price_level_id || null],
    enabled: favList.length > 0,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const entries = await Promise.all(
        favList.map(async (fav) => {
          const key = String(fav.code || fav.id);
          try {
            const live = await marketplaceService.getProductBySlug(
              fav.code || String(fav.id)
            );
            return [key, live || null];
          } catch {
            return [key, null];
          }
        })
      );
      return Object.fromEntries(entries);
    },
  });

  return (
    <BasicLayout>
      <Redes />

      <div style={{ maxWidth: "820px", margin: "1rem auto 5rem", padding: "0 1rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1rem",
          }}
        >
          <Link
            href="/portal"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              color: "#475569",
              fontWeight: 600,
              textDecoration: "none",
              fontSize: "0.9rem",
            }}
          >
            <BsArrowLeft size={17} />
            <span>Volver al Portal</span>
          </Link>

          <Badge color="danger" pill style={{ fontSize: "0.8rem", padding: "0.4rem 0.75rem" }}>
            {favList.length} {favList.length === 1 ? "favorito" : "favoritos"}
          </Badge>
        </div>

        <h3
          style={{
            fontWeight: 800,
            color: "#1e293b",
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <BsHeartFill color="#e11d48" size={22} />
          <span>Mis Favoritos</span>
        </h3>

        {favList.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "3rem 1.25rem",
              background: "#ffffff",
              borderRadius: "1rem",
              border: "1px solid #e2e8f0",
            }}
          >
            <BsHeart size={42} color="#cbd5e1" style={{ marginBottom: "0.75rem" }} />
            <h5 style={{ fontWeight: 700, color: "#334155", marginBottom: "0.4rem" }}>
              Aún no tienes productos favoritos
            </h5>
            <p style={{ color: "#64748b", fontSize: "0.9rem", marginBottom: "1.25rem" }}>
              Toca el corazón en cualquier producto del catálogo para guardarlo aquí y seguir su precio y disponibilidad en tiempo real.
            </p>
            <Link href="/" passHref legacyBehavior>
              <Button color="primary" style={{ borderRadius: "0.6rem", fontWeight: 700 }}>
                Explorar Catálogo
              </Button>
            </Link>
          </div>
        ) : isLoading ? (
          <div style={{ textAlign: "center", padding: "3rem 0", color: "#64748b" }}>
            <Spinner size="sm" color="primary" /> Verificando precios y disponibilidad...
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
              gap: "0.9rem",
            }}
          >
            {favList.map((fav) => {
              const key = String(fav.code || fav.id);
              const liveProduct = liveMap[key];
              const isInactive = liveProduct === null;
              const soldout = !isInactive && isProductSoldout(liveProduct);
              const activeProduct = liveProduct || fav;
              const livePrice = Number(
                liveProduct?.variants?.[0]?.price ??
                  liveProduct?.price ??
                  fav.price ??
                  0
              );
              const oldPrice = Number(fav.price || 0);
              const priceChanged =
                !isInactive && oldPrice > 0 && livePrice > 0 && livePrice !== oldPrice;
              const imageUrl = resolveImageUrl(activeProduct.image || fav.image);

              return (
                <div
                  key={key}
                  style={{
                    background: "#ffffff",
                    borderRadius: "0.85rem",
                    border: "1px solid #e2e8f0",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    opacity: isInactive ? 0.65 : 1,
                    boxShadow: "0 2px 6px rgba(15, 23, 42, 0.05)",
                    position: "relative",
                  }}
                >
                  {(isInactive || soldout) && (
                    <span
                      style={{
                        position: "absolute",
                        top: "0.6rem",
                        left: "0.6rem",
                        zIndex: 2,
                        backgroundColor: isInactive ? "#475569" : "#dc2626",
                        color: "#ffffff",
                        fontSize: "0.7rem",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        padding: "0.2rem 0.55rem",
                        borderRadius: "0.35rem",
                      }}
                    >
                      {isInactive ? "No disponible" : "Agotado"}
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label="Quitar de favoritos"
                    onClick={() => toggleFavorite(fav)}
                    style={{
                      position: "absolute",
                      top: "0.55rem",
                      right: "0.55rem",
                      zIndex: 2,
                      width: "34px",
                      height: "34px",
                      borderRadius: "50%",
                      border: "1px solid #fecdd3",
                      background: "rgba(255,255,255,0.95)",
                      color: "#e11d48",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <BsTrash size={14} />
                  </button>

                  <button
                    type="button"
                    disabled={isInactive}
                    onClick={() => !isInactive && openProductModal(liveProduct)}
                    style={{
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      width: "100%",
                      cursor: isInactive ? "not-allowed" : "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{
                        width: "100%",
                        aspectRatio: "1 / 1",
                        background: "#f8fafc",
                        overflow: "hidden",
                      }}
                    >
                      <img
                        src={imageUrl}
                        alt={activeProduct.name || "Producto"}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                          filter: isInactive ? "grayscale(100%)" : "none",
                        }}
                        onError={handleImageError}
                      />
                    </div>
                  </button>

                  <div
                    style={{
                      padding: "0.75rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.45rem",
                      flex: 1,
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: "0.88rem",
                        color: "#1e293b",
                        textTransform: "uppercase",
                        lineHeight: 1.25,
                      }}
                    >
                      {activeProduct.name || fav.name}
                    </div>

                    {!isInactive ? (
                      livePrice > 0 ? (
                        <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
                          <strong style={{ color: "#fd384f", fontSize: "1.05rem", fontWeight: 800 }}>
                            {formatCurrency(livePrice)}
                          </strong>
                          {priceChanged && oldPrice > 0 && (
                            <span
                              style={{
                                fontSize: "0.75rem",
                                color: "#94a3b8",
                                textDecoration: "line-through",
                              }}
                            >
                              {formatCurrency(oldPrice)}
                            </span>
                          )}
                        </div>
                      ) : null
                    ) : (
                      <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                        Este producto fue retirado o inactivado del catálogo.
                      </span>
                    )}

                    <Button
                      size="sm"
                      disabled={isInactive || soldout}
                      onClick={() => openProductModal(liveProduct)}
                      style={{
                        marginTop: "auto",
                        backgroundColor: isInactive || soldout ? "#9ca3af" : "#ffd814",
                        borderColor: isInactive || soldout ? "#9ca3af" : "#ffd814",
                        color: isInactive || soldout ? "#ffffff" : "#111111",
                        fontWeight: 600,
                        borderRadius: "0.45rem",
                      }}
                    >
                      {isInactive ? "Inactivo" : soldout ? "Agotado" : "Ver y Pedir"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
