/**
 * src/pages/categorias/[slug].js
 * Vista de categorías y grupos por línea con jerarquía y redirección inteligente.
 */

import React, { useEffect } from "react";
import { useRouter } from "next/router";
import { useCategories } from "@/hooks/useCategories";
import { getSmartTarget } from "@/api/category";
import { BasicLayout } from "@/layouts";
import {
  ListCategories,
  Redes,
  Footer,
  FooterApp,
} from "@/components";

export default function SuperCategoryPage() {
  const router = useRouter();
  const { slug } = router.query;
  const { superCategories, isLoading } = useCategories();

  const superCategory = superCategories?.find(
    (c) =>
      String(c.slug).toLowerCase() === String(slug).toLowerCase() ||
      String(c.id) === String(slug) ||
      String(c.codigo) === String(slug)
  );

  useEffect(() => {
    if (!superCategory) return;
    const smart = getSmartTarget(superCategory);
    if (smart.href && !smart.href.startsWith(`/categorias/${slug}`)) {
      router.replace(smart.href);
    }
  }, [superCategory, slug, router]);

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

  if (!superCategory) {
    return (
      <BasicLayout>
        <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
          <p style={{ color: "rgb(72, 0, 78)", fontWeight: 600 }}>
            No se encontró esta categoría.
          </p>
        </div>
      </BasicLayout>
    );
  }

  return (
    <BasicLayout>
      <Redes />
      <ListCategories superCategories={superCategory} />
      <FooterApp />
      <Footer />
    </BasicLayout>
  );
}
