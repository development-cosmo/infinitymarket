import React from "react";
import Link from "next/link";
import { CardImg, CardTitle } from "reactstrap";
import { formatCurrency, resolveImageUrl, handleImageError } from "@/utils/formatters";
import styles from "./Retail.module.scss";

export function RetailProductCard({ product, onOpen }) {
  return (
    <Link
      href={`/${product.code || product.id}`}
      className={styles.list__product}
      onClick={(e) => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
          e.preventDefault();
          onOpen(product);
        }
      }}
    >
      <CardImg
        alt={product.name}
        src={resolveImageUrl(product.image)}
        onError={handleImageError}
      />

      <div className={styles.product}>
        <CardTitle className={styles.title}>
          <h5>{product.name}</h5>
          {Number(product.price || 0) > 0 && (
            <h6>{formatCurrency(Number(product.price || 0))}</h6>
          )}
        </CardTitle>
      </div>
    </Link>
  );
}
