import React, { useEffect, useState } from "react";
import { Categories } from "@/api/category";
import Link from "next/link";
import styles from "./Footer.module.scss";

const categoriesCtrl = new Categories();

export function Footer() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const response = await categoriesCtrl.getAll();
        if (isMounted) setCategories(response || []);
      } catch (error) {
        console.error(error);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className={styles.footer}>
      <div>
        <div className={styles.content}>
          <h6>SOBRE NOSOTROS</h6>
          <div className={styles.link}>
            <p>
              <Link href="/about">Nosotros</Link>
            </p>
            <p>
              <Link href="/contact">Contacto</Link>
            </p>
          </div>
        </div>

        <h6>CATEGORÍAS</h6>
        <div className={styles.link}>
          {(categories || []).map((category) => (
            <p key={category.id || category.code || category.name}>
              <Link href={`/products/${category.slug}`}>{category.name}</Link>
            </p>
          ))}
        </div>
      </div>
      <div>
        <p className={styles.copyright}>
          NACIOTEX DISTRIBUIDORA Copyright © {new Date().getFullYear()}. Todos los derechos reservados <br />
          Desarrollado por: UVASOFT <br />
          Cel: 324 488 3630 Versión 7.0.0
        </p>
      </div>
    </div>
  );
}
