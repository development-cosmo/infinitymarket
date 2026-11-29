/**
 * src/utils/formatters.js
 * Formateadores estándar según reglas de precisión de UVA ERP.
 * Incluye fallback vectorial embebido (Data URI) y guardia idempotente contra bucles onError en React.
 */

import { BASE_NAME } from "../config/constants";

// Hoisted Intl Formatters para evitar reconstrucción costosa en cada render (Zero-GC)
const currencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("es-CO");

// Placeholder SVG embebido: 0 peticiones HTTP, imposible que dé 404 o genere bucle infinito
export const FALLBACK_IMAGE_DATA_URI =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">' +
      '<rect width="400" height="400" fill="#f1f5f9"/>' +
      '<g fill="none" stroke="#94a3b8" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="120" y="125" width="160" height="120" rx="14"/>' +
      '<circle cx="165" cy="165" r="14" fill="#94a3b8" stroke="none"/>' +
      '<path d="M128 232l44-44 32 32 24-24 44 36"/>' +
      "</g>" +
      '<text x="200" y="286" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="600" fill="#64748b">Sin imagen</text>' +
      "</svg>"
  );

export const handleImageError = (event) => {
  const img = event?.currentTarget || event?.target;
  if (!img) return;
  if (img.dataset?.fallbackApplied === "1") return;
  if (img.dataset) {
    img.dataset.fallbackApplied = "1";
  }
  img.src = FALLBACK_IMAGE_DATA_URI;
};

export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return "$ 0";
  }
  return currencyFormatter.format(Number(amount));
};

export const formatNumber = (num) => {
  if (num === null || num === undefined || isNaN(Number(num))) return "0";
  return numberFormatter.format(Number(num));
};

export const resolveImageUrl = (img, fallback = FALLBACK_IMAGE_DATA_URI) => {
  if (!img || typeof img !== "string") return fallback;
  const trimmed = img.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") return fallback;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  const upload = "image/upload/";
  const scale = "c_scale,f_auto,q_auto,w_800/";
  if (trimmed.includes(upload)) {
    const parts = trimmed.split(upload);
    return `${BASE_NAME}${upload}${scale}${parts[1] || parts[0]}`;
  }
  return `${BASE_NAME}${trimmed}`;
};
