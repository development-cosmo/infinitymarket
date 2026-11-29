/**
 * src/components/ListCategories/ListCategories.js
 * Renderizado de Grupos y Subgrupos con navegación jerárquica UVA.
 */

import React from "react";
import Link from "next/link";
import { CardImg, CardTitle } from "reactstrap";
import { BiChevronRight } from "react-icons/bi";
import styles from "./ListCategories.module.scss";
import { getSmartTarget } from "@/api/category";
import { resolveImageUrl, handleImageError } from "@/utils/formatters";

export function ListCategories({ superCategories }) {
  const categories = superCategories?.categories || superCategories?.groups || [];
  const isGroupView = superCategories?.type === "group" || superCategories?.filterType === "group";
  const sectionTitle = isGroupView
    ? `SUBGRUPOS DE ${superCategories?.name?.toUpperCase() || ""}`
    : `${superCategories?.name?.toUpperCase() || "CATEGORÍAS"}`;

  return (
    <section className={styles.content}>
      <div className={styles.headerWrapper}>
        <h4 className={styles.centeredTitle}>{sectionTitle}</h4>
        {superCategories?.slug && (
          <div className={styles.actionWrapper}>
            <Link href={`/products/${superCategories.slug}`} className={styles.discreteLink}>
              <span>Ver todos los productos</span>
              <BiChevronRight size={18} />
            </Link>
          </div>
        )}
      </div>

      <div className={styles.list}>
        {categories.map((category) => {
          const imageUrl = resolveImageUrl(category.image);
          const { href: targetHref } = getSmartTarget(category);

          return (
            <Link
              key={category.id}
              href={targetHref}
              prefetch
              className={styles.card}
            >
              <CardImg
                alt={`Imagen de ${category.name}`}
                src={imageUrl}
                className={styles.skeleton}
                onError={handleImageError}
              />
              <div className={styles.category}>
                <CardTitle className={styles.title}>
                  <h6>{category.name}</h6>
                </CardTitle>
                <span className={styles.seeMore}>Ver más</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
