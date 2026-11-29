import React from "react";
import { useProductModal } from "@/contexts/ProductModalContext";
import { RetailProductCard } from "./RetailProductCard";
import styles from "./Retail.module.scss";

const EMPTY_LIST = [];

export function Exclusive({ products = EMPTY_LIST }) {
  const { openProductModal } = useProductModal();
  const list = Array.isArray(products) ? products : EMPTY_LIST;

  return (
    <div className={styles.content}>
      <h5>Te va a encantar</h5>
      <div className={styles.listExclusive}>
        {list.map((product) => {
          const itemKey = product.id
            ? `excl-${product.id}`
            : `excl-${product.code || product.name}`;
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
