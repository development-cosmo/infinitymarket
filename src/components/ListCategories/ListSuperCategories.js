/**
 * src/components/ListCategories/ListSuperCategories.js
 * Renderizado de Líneas de producto con navegación inteligente y formateador de URLs.
 */

import React from "react";
import Link from "next/link";
import styles from "./ListCategories.module.scss";
import { CardImg, CardTitle } from "reactstrap";
import { getSmartTarget } from "@/api/category";
import { resolveImageUrl, handleImageError } from "@/utils/formatters";

export function ListSuperCategories({ superCategories }) {
  return (
    <section className={styles.content}>
      <h4>CATEGORÍAS</h4>

      <div className={styles.list}>
        {superCategories?.map((supercat) => {
          const imageUrl = resolveImageUrl(supercat.image);
          const { href: targetHref } = getSmartTarget(supercat);

          return (
            <Link
              key={supercat.id}
              href={targetHref}
              prefetch
              className={styles.card}
            >
              <CardImg
                alt={`Imagen de ${supercat.name}`}
                src={imageUrl}
                className={styles.skeleton}
                onError={handleImageError}
              />
              <div className={styles.category}>
                <CardTitle className={styles.title}>
                  <h6>{supercat.name}</h6>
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
