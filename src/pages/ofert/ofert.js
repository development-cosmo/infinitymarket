import React from "react";
import { Footer, FooterApp, Promotion, NotFound, Redes } from "@/components";
import { BasicLayout } from "@/layouts";
import { useCatalog } from "@/hooks/useCatalog";

export default function OfertPage() {
  const { products, isLoading } = useCatalog({ filters: {}, search: "", page: 1, pageSize: 30 });
  const hasProduct = products.length > 0;

  return (
    <BasicLayout>
      <Redes />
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
        <Promotion products={products} />
      ) : (
        <NotFound title="Uppss... en este momento no hay productos en oferta" />
      )}
      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
