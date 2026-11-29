import React from "react";
import { Carousel } from "react-responsive-carousel";
import { resolveImageUrl, handleImageError } from "@/utils/formatters";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import styles from "./ImageCarousel.module.scss";
import { CardImg } from "reactstrap";

export function ImageCarousel(props) {
  const { images } = props;

  if (!images || images.length === 0) return null;

  const handleOpen = (url) => {
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Carousel
      infiniteLoop={true}
      showThumbs={false}
      showStatus={false}
      preventMovementUntilSwipeScrollTolerance={true}
    >
      {images.map((image, index) => {
        const url = resolveImageUrl(typeof image === "string" ? image : image?.image);
        const itemKey = typeof image === "string" ? image : (image?.id ? `img-${image.id}` : url);

        return (
          <button
            type="button"
            onClick={() => handleOpen(url)}
            className={styles.carousel}
            key={itemKey}
            title="Clic para ver imagen en tamaño completo"
            style={{ background: "none", border: "none", padding: 0, width: "100%", cursor: "pointer" }}
          >
            <CardImg
              alt={`Slide ${index + 1}`}
              src={url}
              onError={handleImageError}
            />
          </button>
        );
      })}
    </Carousel>
  );
}
