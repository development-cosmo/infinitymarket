/**
 * src/hooks/useQuickReorder.js
 * Hook de responsabilidad única para repetir un pedido anterior ("Pedido Rápido").
 * Valida en vivo precio vigente (según nivel comercial del cliente) y disponibilidad de stock
 * antes de poblar el carrito y abrir el modal de checkout.
 */

import { useState, useCallback } from "react";
import { marketplaceService } from "@/api/marketplaceService";
import { useCart } from "./useCart";
import { useProductModal } from "@/contexts/ProductModalContext";
import { resolveImageUrl } from "@/utils/formatters";
import { toast } from "sonner";

function extractOrderLines(order) {
  if (!order) return [];
  if (Array.isArray(order.lines) && order.lines.length > 0) return order.lines;
  if (Array.isArray(order.details) && order.details.length > 0) return order.details;
  if (Array.isArray(order.items) && order.items.length > 0) return order.items;
  return [];
}

function findMatchingVariant(product, line) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (variants.length === 0) return null;

  const targetVariantId = line.variant_id ?? line.variant?.id ?? line.variant ?? null;
  const targetSku = line.variant_sku || line.sku || line.code || line.item_code || null;

  if (targetVariantId) {
    const byId = variants.find((v) => String(v.id) === String(targetVariantId));
    if (byId) return byId;
  }
  if (targetSku) {
    const bySku = variants.find(
      (v) => v.sku && String(v.sku).toLowerCase() === String(targetSku).toLowerCase()
    );
    if (bySku) return bySku;
  }
  return targetVariantId || targetSku ? null : variants[0];
}

async function resolveLineAgainstCatalog(line, priceLevelId) {
  const qty = Math.max(1, parseInt(line.quantity, 10) || 1);
  const rawName = line.variant_name || line.description || line.item_name || line.name || "Producto";
  const sku = line.variant_sku || line.sku || line.code || line.item_code || "";
  const productId = line.product_id || line.item_id || line.item?.id || null;
  const variantId = line.variant_id ?? line.variant?.id ?? line.variant ?? null;

  let product = null;
  try {
    if (productId) {
      product = await marketplaceService.getProductById(productId, priceLevelId, { skipCache: true });
    }
    if (!product && sku) {
      product = await marketplaceService.getProductBySlug(sku);
    }
    if (!product && rawName && rawName !== "Producto") {
      const searchRes = await marketplaceService.getCatalog({}, rawName, 1, priceLevelId, 10);
      const candidates = Array.isArray(searchRes) ? searchRes : (searchRes?.results || []);
      if (variantId) {
        product = candidates.find((p) =>
          (p.variants || []).some((v) => String(v.id) === String(variantId))
        ) || null;
      } else if (sku) {
        product = candidates.find((p) =>
          (p.variants || []).some((v) => v.sku && String(v.sku).toLowerCase() === String(sku).toLowerCase())
        ) || null;
      }
    }
  } catch {
    product = null;
  }

  if (!product) {
    return { ok: false, reason: "unavailable", name: rawName };
  }

  const variant = findMatchingVariant(product, line);
  if (!variant) {
    return { ok: false, reason: "unavailable", name: rawName };
  }
  const isSoldout = Boolean(
    variant?.validate_stock && Number(variant.actual_stock || 0) <= 0
  );
  if (isSoldout) {
    return { ok: false, reason: "soldout", name: variant?.name || product.name || rawName };
  }

  const livePrice = Number(
    variant?.price ?? variant?.retail_catalog_price ?? product.price ?? line.unit_price ?? 0
  );
  const image = resolveImageUrl(variant?.image || product.image);

  return {
    ok: true,
    qty,
    item: {
      id: variant?.id || variantId || product.id,
      productId: product.id,
      code: variant?.sku || product.code || sku,
      name: variant?.name || product.name || rawName,
      price: isNaN(livePrice) ? 0 : livePrice,
      image,
    },
  };
}

export function useQuickReorder() {
  const { addCart, user } = useCart();
  const { openCartModal } = useProductModal();
  const [reorderingOrderId, setReorderingOrderId] = useState(null);

  const reorderFromOrder = useCallback(
    async (order, { onComplete } = {}) => {
      if (!order?.id || reorderingOrderId) return;

      setReorderingOrderId(order.id);
      try {
        let lines = extractOrderLines(order);
        if (lines.length === 0) {
          const fullOrder = await marketplaceService.getCustomerOrderById(order.id);
          lines = extractOrderLines(fullOrder);
        }

        if (lines.length === 0) {
          toast.warning("Este pedido no tiene productos para repetir.");
          return;
        }

        const priceLevelId = user?.price_level_id || null;
        const results = await Promise.all(
          lines.map((line) => resolveLineAgainstCatalog(line, priceLevelId))
        );

        let addedCount = 0;
        const skipped = [];

        results.forEach((res) => {
          if (res.ok) {
            addCart(res.item, res.qty);
            addedCount += 1;
          } else {
            skipped.push(res.name);
          }
        });

        if (addedCount === 0) {
          toast.error("Los productos de este pedido ya no están disponibles en el catálogo.");
          return;
        }

        if (skipped.length > 0) {
          toast.warning(
            `Se agregaron ${addedCount} producto(s). ${skipped.length} omitido(s) por falta de stock o retiro.`
          );
        }

        if (onComplete) onComplete();
        openCartModal();
      } catch {
        toast.error("No fue posible cargar el pedido anterior. Intenta nuevamente.");
      } finally {
        setReorderingOrderId(null);
      }
    },
    [addCart, openCartModal, reorderingOrderId, user?.price_level_id]
  );

  return {
    reorderFromOrder,
    reorderingOrderId,
    isReordering: Boolean(reorderingOrderId),
  };
}
