import React from "react";
import { FooterApp, SearchTable, NotFound } from "@/components";
import { useCatalog } from "@/hooks/useCatalog";

export default function FeaturedPage() {
  const { products, isLoading } = useCatalog({ filters: {}, search: "", page: 1, pageSize: 30 });
  const hasProduct = products.length > 0;

  return (
    <>
      {isLoading && !hasProduct ? (
        <div style={{ textAlign: "center", padding: "4rem 1rem" }}>
          <div
            className="spinner-border"
            role="status"
            style={{ color: "#ffd814", width: "2.75rem", height: "2.75rem" }}
          >
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : hasProduct ? (
        <SearchTable products={products} />
      ) : (
        <NotFound title="No se encontraron productos" />
      )}
      <FooterApp />
    </>
  );
}
