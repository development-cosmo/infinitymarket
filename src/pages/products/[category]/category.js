/**
 * src/pages/products/[category]/category.js
 * Vista de productos de categoría 100% impulsada por React Query (caché 3h),
 * con navegación instantánea (0ms al volver a categorías ya visitadas),
 * Scroll Automático en lotes de 30 y Descubrimiento Continuo.
 */

import React, { useMemo } from "react";
import { useRouter } from "next/router";
import { BasicLayout } from "@/layouts";
import {
  Listproducts,
  Footer,
  NotFound,
  FooterApp,
  Redes,
} from "@/components";
import { useContinuousCatalog } from "@/hooks/useCatalog";
import { useCategories } from "@/hooks/useCategories";
import { resolveCategoryFromSuperCategories } from "@/api/category";

export default function CategoryPage() {
  const router = useRouter();
  const slug = router.isReady ? String(router.query.category || "") : "";
  const { superCategories, discoveryStream } = useCategories();

  const category = useMemo(
    () => resolveCategoryFromSuperCategories(superCategories, slug),
    [superCategories, slug]
  );

  const categoryTitle = category?.name || "Catálogo de Productos";

  const filters = useMemo(() => {
    const f = {};
    if (category?.id && category.id !== "all") {
      if (category.filterType === "line") f.line = category.id;
      else if (category.filterType === "subgroup") f.subgroup = category.id;
      else f.group = category.id;
    }
    return f;
  }, [category]);

  const isQueryEnabled = Boolean(router.isReady && category);

  const {
    categoryProducts,
    recommendedProducts,
    totalCategory,
    isDiscoveryActive,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    isLoading,
  } = useContinuousCatalog({
    filters,
    pageSize: 30,
    enabled: isQueryEnabled,
    enabledDiscovery: Boolean(discoveryStream),
  });

  const showLoader = !router.isReady || (isLoading && categoryProducts.length === 0);
  const hasProducts = categoryProducts.length > 0;

  return (
    <div>
      <BasicLayout>
        <Redes />
        {showLoader ? (
          <div style={{ textAlign: "center", padding: "4rem 1rem" }}>
            <div
              className="spinner-border"
              role="status"
              style={{ color: "#ffd814", width: "2.75rem", height: "2.75rem" }}
            >
              <span className="visually-hidden">Cargando...</span>
            </div>
            <p style={{ marginTop: "0.9rem", fontWeight: 600 }}>
              Cargando productos...
            </p>
          </div>
        ) : hasProducts ? (
          <Listproducts
            products={categoryProducts}
            title={categoryTitle}
            total={totalCategory || categoryProducts.length}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            fetchNextPage={fetchNextPage}
            recommendedProducts={recommendedProducts}
            isDiscoveryActive={isDiscoveryActive}
          />
        ) : (
          <NotFound title="No hay productos disponibles en esta categoría en este momento" />
        )}
        <FooterApp />
        <Footer />
      </BasicLayout>
    </div>
  );
}
