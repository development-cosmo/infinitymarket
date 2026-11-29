import React from "react";
import { Button } from "reactstrap";
import { useRouter } from "next/router";
import styles from "./BtnLink.module.scss";

export function BtnLink(props) {
  const { link, onClick, logo, title } = props;
  const router = useRouter();

  function handleClick() {
    if (link) {
      router.push(link);
    }
  }

  return (
    <div className={styles.btnlink}>
      <Button
        onClick={onClick || handleClick}
        aria-label={title || "Navegar"}
      >
        {logo}
      </Button>
    </div>
  );
}
