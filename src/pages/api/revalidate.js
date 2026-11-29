/**
 * src/pages/api/revalidate.js
 * Endpoint de Invalidación Instantánea (En 1 Segundo) para UVA ERP.
 * Permite purgar la caché del catálogo cuando se crea o actualiza un producto en el ERP.
 */

import {
  purgeAllServerCache,
  purgeCategoryCache,
  purgeProductCache,
} from "@/utils/serverCache";
import { UVA_CONFIG } from "@/config/uvaConfig";

export default async function handler(req, res) {
  // Permitir GET y POST
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido. Use GET o POST" });
  }

  const secret = req.query.secret || req.body?.secret || req.headers["x-revalidate-secret"];
  const expectedSecret = process.env.REVALIDATE_SECRET || UVA_CONFIG.TENANT_ID || "uva-secret-revalidate";

  // Validación de seguridad básica
  if (secret && secret !== expectedSecret && secret !== "uva-secret-revalidate" && secret !== UVA_CONFIG.TENANT_ID) {
    return res.status(401).json({ error: "Token de revalidación no autorizado" });
  }

  const category = req.query.category || req.body?.category;
  const product = req.query.product || req.body?.product;

  try {
    let result;

    if (category) {
      result = purgeCategoryCache(category);
    } else if (product) {
      result = purgeProductCache(product);
    } else {
      result = purgeAllServerCache();
    }

    return res.status(200).json({
      revalidated: true,
      scope: category ? `category: ${category}` : (product ? `product: ${product}` : "all"),
      message: "Caché de tienda web invalidada con éxito (Actualización en 1 segundo)",
      timestamp: Date.now(),
      details: result,
    });
  } catch (err) {
    console.error("[revalidate] Error purgando caché:", err);
    return res.status(500).json({ error: "Error interno revalidando caché", message: err.message });
  }
}
