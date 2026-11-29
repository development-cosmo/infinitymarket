/**
 * src/pages/home/home.js
 * Página de inicio oficial del catálogo conectada mediante TanStack React Query.
 * Al llegar al final de las categorías, activa de forma diferida (lazy)
 * el feed de productos con scroll infinito de 30 en 30 (caché 3h).
 */

import React, { useEffect, useRef, useState } from "react";
import { BasicLayout } from "@/layouts";
import {
  ListSuperCategories,
  Listproducts,
  Footer,
  FooterApp,
  Redes,
} from "@/components";
import { useCategories } from "@/hooks/useCategories";
import { useInfiniteCatalog } from "@/hooks/useCatalog";

const EMPTY_FILTERS = {};

export default function SuperCategoryPage() {
  const { superCategories, isLoading, isError, isOffline, refetch } = useCategories();
  const [showFeed, setShowFeed] = useState(false);
  const feedTriggerRef = useRef(null);

  useEffect(() => {
    if (showFeed || !superCategories || superCategories.length === 0) return;
    const node = feedTriggerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShowFeed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShowFeed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px", threshold: 0.01 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [showFeed, superCategories]);

  const {
    products: feedProducts,
    total: totalFeed,
    isLoading: isLoadingFeed,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteCatalog({
    filters: EMPTY_FILTERS,
    search: "",
    pageSize: 30,
    enabled: showFeed,
  });

  if (isLoading) {
    return (
      <BasicLayout>
        <div style={{ textAlign: "center", padding: "4rem 1rem" }}>
          <div
            className="spinner-border"
            role="status"
            style={{ color: "#ffd814", width: "3rem", height: "3rem" }}
          >
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p style={{ marginTop: "1rem", color: "rgb(72, 0, 78)", fontWeight: 600 }}>
            Cargando categorías...
          </p>
        </div>
      </BasicLayout>
    );
  }

  if (isError || isOffline) {
    return (
      <BasicLayout>
        <Redes />
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "3rem 1rem 6rem",
          }}
        >
          <div
            style={{
              maxWidth: "420px",
              width: "100%",
              backgroundColor: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "1rem",
              padding: "2rem 1.5rem",
              textAlign: "center",
              boxShadow: "0 10px 25px rgba(15, 23, 42, 0.08)",
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                backgroundColor: "#fef2f2",
                color: "#dc2626",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.6rem",
                marginBottom: "1rem",
              }}
            >
              ⚠️
            </div>
            <h5 style={{ fontWeight: 700, color: "#1e293b", marginBottom: "0.5rem" }}>
              Catálogo fuera de línea
            </h5>
            <p style={{ fontSize: "0.9rem", color: "#64748b", marginBottom: "1.25rem", lineHeight: 1.45 }}>
              En este momento no es posible conectar con el servidor del catálogo. Por favor intenta nuevamente en unos minutos.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              style={{
                backgroundColor: "#ffd814",
                color: "#1e293b",
                border: "none",
                borderRadius: "0.5rem",
                padding: "0.55rem 1.5rem",
                fontWeight: 700,
                fontSize: "0.9rem",
                boxShadow: "0 2px 6px rgba(0, 0, 0, 0.14)",
                cursor: "pointer",
              }}
            >
              Reintentar
            </button>
          </div>
        </div>
        <FooterApp />
        <Footer />
      </BasicLayout>
    );
  }

  return (
    <BasicLayout>
      <Redes />

      {superCategories && superCategories.length > 0 ? (
        <ListSuperCategories superCategories={superCategories} />
      ) : (
        <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
          <p style={{ color: "rgb(72, 0, 78)", fontWeight: 600 }}>
            No hay líneas de productos disponibles en este momento.
          </p>
        </div>
      )}

      {/* Centinela lazy al final de las categorías */}
      <div ref={feedTriggerRef} style={{ height: "1px", width: "100%" }} />

      {showFeed && (
        <section style={{ marginTop: "1.5rem", marginBottom: "4rem" }}>
          {isLoadingFeed && feedProducts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "2rem 1rem" }}>
              <div
                className="spinner-border spinner-border-sm"
                role="status"
                style={{ color: "#ffd814", width: "2rem", height: "2rem" }}
              >
                <span className="visually-hidden">Cargando productos...</span>
              </div>
              <p style={{ marginTop: "0.6rem", fontSize: "0.9rem", fontWeight: 600 }}>
                Cargando productos...
              </p>
            </div>
          ) : feedProducts.length > 0 ? (
            <>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  padding: "0 1rem",
                  marginBottom: "0.5rem",
                }}
              >
                <div style={{ flex: 1, height: "1px", backgroundColor: "rgba(100, 116, 139, 0.28)" }} />
                <span
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "#64748b",
                  }}
                >
                  Todos los productos
                </span>
                <div style={{ flex: 1, height: "1px", backgroundColor: "rgba(100, 116, 139, 0.28)" }} />
              </div>
              <Listproducts
                products={feedProducts}
                total={totalFeed || feedProducts.length}
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                fetchNextPage={fetchNextPage}
              />
            </>
          ) : null}
        </section>
      )}

      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
