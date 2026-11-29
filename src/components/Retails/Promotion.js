import React from "react";
import { useProductModal } from "@/contexts/ProductModalContext";
import { RetailProductCard } from "./RetailProductCard";
import styles from "./Retail.module.scss";

const EMPTY_LIST = [];

export function Promotion({ products = EMPTY_LIST }) {
  const { openProductModal } = useProductModal();
  const list = Array.isArray(products) ? products : EMPTY_LIST;

  return (
    <div className={styles.content}>
      <h5>Promociones</h5>
      <div className={styles.list}>
        {list.map((product) => {
          const itemKey = product.id
            ? `promo-${product.id}`
            : `promo-${product.code || product.name}`;
          return (
            <RetailProductCard
              key={itemKey}
              product={product}
              onOpen={openProductModal}
            />
          );
        })}
      </div>
    </div>
  );
}
