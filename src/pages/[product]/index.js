export { default } from "./product";
import { serverCache } from "@/utils/serverCache";
import { marketplaceService } from "@/api/marketplaceService";

export async function getServerSideProps(context) {
  try {
    const { params, query, res } = context;
    const { product } = params;
    const forceRefresh = query?.refresh === "1" || query?.nocache === "1";

    // Configurar Cache-Control HTTP para el navegador (3 horas = 10,800s, 24h SWR)
    if (res && !forceRefresh) {
      res.setHeader(
        "Cache-Control",
        "public, max-age=10800, stale-while-revalidate=86400"
      );
    } else if (res && forceRefresh) {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    }

    const cacheKey = `prod_detail_${product}`;
    let cachedData = forceRefresh ? null : serverCache.get(cacheKey);

    if (!cachedData) {
      const responseProduct = await marketplaceService.getProductBySlug(product);
      const productObj = responseProduct || null;

      cachedData = {
        product: productObj ? [productObj] : [],
      };

      if (productObj) {
        serverCache.set(cacheKey, cachedData);
      }
    }

    return {
      props: cachedData,
    };
  } catch (error) {
    console.error("Error en getServerSideProps de producto:", error);
    return {
      props: {
        product: [],
      },
    };
  }
}
