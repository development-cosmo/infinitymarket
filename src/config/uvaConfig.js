/**
 * uvaConfig.js
 * Configuración universal del catálogo conectado a UVA ERP / COSMO API.
 * Dominio oficial multitenant: https://{tenant}.cosmo-media.site/api/v1
 */

const DEFAULT_TENANT = "infinitymarket";
const activeTenant = process.env.NEXT_PUBLIC_UVA_TENANT || DEFAULT_TENANT;

export const UVA_CONFIG = {
  // Identificador de Schema / Tenant en la base de datos de UVA
  TENANT_ID: activeTenant,

  // URL base oficial de la API: subdominio dinámico por tenant
  BASE_API: process.env.NEXT_PUBLIC_UVA_API || `https://${activeTenant}.cosmo-media.site/api/v1`,

  // Nombre comercial de la tienda
  STORE_NAME: process.env.NEXT_PUBLIC_STORE_NAME || "Infinity Market Distribuidora",

  // Línea oficial de WhatsApp para recepción y seguimiento de pedidos
  WHATSAPP_PHONE: process.env.NEXT_PUBLIC_WHATSAPP_PHONE || "573216540641",

  // Niveles de precio estándar
  PRICE_LEVEL_RETAIL: Number(process.env.NEXT_PUBLIC_PRICE_LEVEL_RETAIL) || 1,    // Detal
  PRICE_LEVEL_WHOLESALE: Number(process.env.NEXT_PUBLIC_PRICE_LEVEL_WHOLESALE) || 2, // Por mayor

  // Claves de almacenamiento local (aisladas estrictamente por catálogo)
  STORAGE_KEYS: {
    AUTH_TOKEN: `uva_${activeTenant}_token`,
    AUTH_USER: `uva_${activeTenant}_user`,
    CART: `uva_${activeTenant}_cart`,
    FAVORITES: `uva_${activeTenant}_favorites`,
    SELLER_ID: `uva_${activeTenant}_seller_id`,
  }
};
