import React from "react";
import Head from "next/head";
import { BasicLayout } from "@/layouts";
import { DetailProduct, FooterApp, Redes, Footer } from "@/components";
import { formatCurrency, resolveImageUrl } from "@/utils/formatters";

export default function ProductPage(props) {
  const { product } = props;
  const currentProduct = Array.isArray(product) ? product[0] : product;

  const title = currentProduct?.name ? `${currentProduct.name} | Infinity Market` : "Infinity Market Catálogo";
  const desc = currentProduct?.description || (currentProduct?.price ? `Compra ${currentProduct.name} por ${formatCurrency(currentProduct.price)} en Infinity Market` : "Catálogo oficial Infinity Market");
  const imgUrl = currentProduct?.image ? resolveImageUrl(currentProduct.image) : "/image/logo.jpeg";

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={desc} />
        {/* OpenGraph para WhatsApp, Facebook, Instagram */}
        <meta property="og:type" content="product" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        <meta property="og:image" content={imgUrl} />
        {currentProduct?.price && (
          <meta property="product:price:amount" content={String(currentProduct.price)} />
        )}
        <meta property="product:price:currency" content="COP" />
        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={desc} />
        <meta name="twitter:image" content={imgUrl} />
      </Head>

      <BasicLayout>
        <Redes />
        <DetailProduct product={product} />
        <FooterApp />
        <Footer />
      </BasicLayout>
    </>
  );
}
