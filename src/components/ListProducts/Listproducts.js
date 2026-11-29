/**
 * src/components/ListProducts/Listproducts.js
 * Grid reactivo de productos con Scroll Infinito (IntersectionObserver con cleanup completo).
 * Soporta Descubrimiento Continuo ("Descubre Más") sin dependencias de Lodash.
 */

import React, { useEffect, useRef } from "react";
import { Available } from "./Available";
import styles from "./Listproducts.module.scss";
import { Spinner } from "reactstrap";

export function Listproducts(props) {
  const {
    products = [],
    title,
    total,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    recommendedProducts,
    isDiscoveryActive,
  } = props;

  const sentinelRef = useRef(null);

  useEffect(() => {
    if (!fetchNextPage || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      {
        rootMargin: "350px",
        threshold: 0.1,
      }
    );

    const currentSentinel = sentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      observer.disconnect();
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const productList = Array.isArray(products) ? products : [];

  return (
    <div className={styles.list}>
      {title && (
        <div className={styles.category}>
          <h2>{title}</h2>
        </div>
      )}

      <div className={styles.product}>
        {productList.map((product) => {
          if (!product) return null;
          const key = product.id ? `p-${product.id}` : `p-${product.code || product.name}`;

          return (
            <React.Fragment key={key}>
              <Available product={product} />
            </React.Fragment>
          );
        })}
      </div>

      {/* Sección de Descubrimiento Continuo (Recomendados del Catálogo General) */}
      {isDiscoveryActive && recommendedProducts && recommendedProducts.length > 0 && (
        <>
          <div
            style={{
              margin: "3.5rem 1rem 1.5rem",
              textAlign: "center",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "5%",
                right: "5%",
                height: "2px",
                background: "linear-gradient(90deg, transparent, #ffd814, transparent)",
                zIndex: 1,
              }}
            />
            <span
              style={{
                position: "relative",
                zIndex: 2,
                backgroundColor: "#e7e6f7",
                padding: "0.5rem 1.75rem",
                borderRadius: "2rem",
                fontWeight: 900,
                fontSize: "1rem",
                color: "#36404b",
                textTransform: "uppercase",
                letterSpacing: "1px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                border: "2px solid #ffd814",
              }}
            >
              Descubre Más
            </span>
            <p style={{ marginTop: "0.85rem", fontSize: "0.85rem", color: "#64748b", fontWeight: 500 }}>
              Otros productos destacados de nuestro catálogo que te pueden interesar
            </p>
          </div>

          <div className={styles.product}>
            {recommendedProducts.map((product) => {
              if (!product) return null;
              const key = product.id ? `rec-${product.id}` : `rec-${product.code || product.name}`;

              return (
                <React.Fragment key={key}>
                  <Available product={product} />
                </React.Fragment>
              );
            })}
          </div>
        </>
      )}

      {/* Centinela de Scroll Infinito con Spinner elegante */}
      <div
        ref={sentinelRef}
        style={{
          height: "80px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          padding: "1rem 0",
        }}
      >
        {isFetchingNextPage && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
              padding: "0.5rem 1.25rem",
              borderRadius: "2rem",
              backgroundColor: "rgba(255, 255, 255, 0.85)",
              backdropFilter: "blur(4px)",
              boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
            }}
          >
            <Spinner size="sm" style={{ color: "#ffd814" }} />
            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#36404b" }}>
              Cargando más productos...
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
