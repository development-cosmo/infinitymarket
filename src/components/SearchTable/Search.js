/**
 * src/components/SearchTable/Search.js
 * Tabla de resultados de búsqueda con diseño unificado y formateador financiero UVA.
 * Sin dependencias de Lodash y con claves estables.
 */

import React from "react";
import { CardImg, CardTitle } from "reactstrap";
import { formatCurrency, resolveImageUrl, handleImageError } from "@/utils/formatters";
import styles from "./SearchTable.module.scss";
import Link from "next/link";
import { FooterApp } from "@/components/FooterApp";
import { useProductModal } from "@/contexts/ProductModalContext";

export function Search(props) {
  const { products = [] } = props;
  const { openProductModal } = useProductModal();
  const productList = Array.isArray(products) ? products : [];
  const productCount = productList.length;

  return (
    <>
      <div className={styles.category}>
        <h2>
          {productCount === 1 ? "1 Producto Encontrado" : `${productCount} Productos Encontrados`}
        </h2>
      </div>

      <div className={styles.list}>
        {productList.map((product) => {
          if (!product) return null;
          const { id, code, name, price, image } = product;
          const imageUrl = resolveImageUrl(image);
          const slug = code || String(id);
          const productPrice = Number(price || 0);
          const itemKey = id ? `search-${id}` : `search-${code || name}`;

          return (
            <div key={itemKey} className={styles.list__product}>
              <Link
                href={`/${slug}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                    e.preventDefault();
                    openProductModal(product);
                  }
                }}
              >
                <CardImg
                  alt={name || "Producto"}
                  src={imageUrl}
                  onError={handleImageError}
                />
                <div className={styles.product}>
                  <CardTitle className={styles.title}>
                    <p>{name}</p>
                    {productPrice > 0 && <h6>{formatCurrency(productPrice)}</h6>}
                  </CardTitle>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
      <FooterApp />
    </>
  );
}
