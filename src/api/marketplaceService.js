/**
 * marketplaceService.js
 * Capa de servicios unificada de UVA ERP para el catálogo y portal de clientes.
 * Entrega directa de variables del servidor sin intermediarios ni adaptadores.
 */

import { uvaFetch } from "./uvaClient.js";

export const marketplaceService = {

  // -----------------------------------
  // 1. Catálogo de Productos
  // -----------------------------------

  /**
   * Obtiene productos del catálogo aplicando filtros y niveles de precio.
   * Retorna directamente la respuesta canónica del servidor Django.
   */
  getCatalog: async (filters = {}, search = "", page = 1, priceLevelId = null, pageSize = 30) => {
    let endpoint = "marketplace/catalog/";
    const params = new URLSearchParams();

    if (page) params.append("page", String(page));
    if (pageSize) params.append("page_size", String(pageSize));
    if (priceLevelId) params.append("price_level_id", String(priceLevelId));
    if (filters.line) params.append("line", String(filters.line));
    if (filters.group) params.append("group", String(filters.group));
    if (filters.subgroup) params.append("subgroup", String(filters.subgroup));
    if (filters.brand) params.append("brand", String(filters.brand));
    if (search) params.append("search", search);

    if (params.toString()) endpoint += `?${params.toString()}`;

    return await uvaFetch(endpoint, { method: "GET" });
  },

  /**
   * Obtiene el detalle de un producto por ID.
   */
  getProductById: async (productId, priceLevelId = null, options = {}) => {
    let endpoint = `marketplace/catalog/${productId}/`;
    if (priceLevelId) endpoint += `?price_level_id=${priceLevelId}`;

    return await uvaFetch(endpoint, { method: "GET", ...options });
  },

  /**
   * Obtiene producto por Slug o búsqueda exacta.
   */
  getProductBySlug: async (slug) => {
    const response = await uvaFetch(`marketplace/catalog/?search=${encodeURIComponent(slug)}`, {
      method: "GET",
    });
    const list = Array.isArray(response) ? response : (response?.results || []);
    return list.find((p) => p.code === slug || String(p.id) === slug) || list[0] || null;
  },

  /**
   * Obtiene los productos relacionados a un producto base.
   */
  getRelatedProducts: async (productId, priceLevelId = null) => {
    try {
      let endpoint = `marketplace/catalog/${productId}/related/`;
      if (priceLevelId) endpoint += `?price_level_id=${priceLevelId}`;
      const response = await uvaFetch(endpoint, { method: "GET" });
      return Array.isArray(response) ? response : (response?.results || []);
    } catch {
      return [];
    }
  },

  /**
   * Obtiene la estructura jerárquica real de categorías (Líneas, Grupos, Subgrupos y Marcas).
   */
  getFilters: async () => {
    return await uvaFetch("marketplace/catalog/filters/", { method: "GET", skipAuth: true, silent: true });
  },

  /**
   * Obtiene los vendedores activos habilitados para Catálogo con su número de WhatsApp.
   */
  getCatalogSellers: async () => {
    return await uvaFetch("marketplace/catalog/sellers/", {
      method: "GET",
      skipAuth: true,
      skipCache: true,
      silent: true,
    });
  },

  /**
   * Busca producto por código de barras o SKU para escaneo rápido (QR / Barcode).
   */
  getProductByBarcode: async (barcode) => {
    const cleanCode = String(barcode || "").trim();
    if (!cleanCode) return null;
    const response = await uvaFetch(`marketplace/catalog/?search=${encodeURIComponent(cleanCode)}`, {
      method: "GET",
      skipAuth: true,
    });
    const list = Array.isArray(response) ? response : (response?.results || []);
    const match = list.find((p) => p.code === cleanCode || p.barcode === cleanCode || String(p.id) === cleanCode) || list[0];
    if (!match) throw new Error("Producto no encontrado");
    return match;
  },

  // -----------------------------------
  // 2. Pedidos y Facturas
  // -----------------------------------

  /**
   * Crea un nuevo pedido formal en el ERP desde la web.
   */
  createOrder: async (orderPayload) => {
    return await uvaFetch("invoicing/marketplace/orders/", {
      method: "POST",
      body: orderPayload,
    });
  },

  /**
   * Obtiene el historial de pedidos del cliente autenticado.
   */
  getCustomerOrders: async (filters = {}, page = 1) => {
    let endpoint = "invoicing/marketplace/orders/";
    const params = new URLSearchParams();
    if (filters.status) params.append("status", filters.status);
    if (filters.search) params.append("search", filters.search);
    if (page) params.append("page", String(page));

    if (params.toString()) endpoint += `?${params.toString()}`;
    return await uvaFetch(endpoint, { method: "GET" });
  },

  /**
   * Obtiene el detalle de un pedido del cliente por ID.
   */
  getCustomerOrderById: async (orderId) => {
    return await uvaFetch(`invoicing/marketplace/orders/${orderId}/`, { method: "GET" });
  },

  /**
   * Cancela un pedido si aún no ha sido confirmado por la tienda.
   */
  cancelOrder: async (orderId) => {
    return await uvaFetch(`invoicing/marketplace/orders/${orderId}/cancel/`, {
      method: "POST",
    });
  },

  /**
   * Actualiza productos, cantidades, dirección o notas de un pedido no confirmado.
   */
  updateOrder: async (orderId, orderPayload) => {
    return await uvaFetch(`invoicing/marketplace/orders/${orderId}/`, {
      method: "PATCH",
      body: orderPayload,
    });
  },

  /**
   * Obtiene el listado de facturas de venta del cliente autenticado.
   */
  getCustomerInvoices: async (filters = {}, page = 1) => {
    let endpoint = "invoicing/marketplace/sales-docs/";
    const params = new URLSearchParams();
    if (filters.status) params.append("status", filters.status);
    if (filters.search) params.append("search", filters.search);
    if (page) params.append("page", String(page));

    if (params.toString()) endpoint += `?${params.toString()}`;
    return await uvaFetch(endpoint, { method: "GET" });
  },

  /**
   * Obtiene el detalle de una factura de venta por ID.
   */
  getCustomerInvoiceById: async (invoiceId) => {
    return await uvaFetch(`invoicing/marketplace/sales-docs/${invoiceId}/`, { method: "GET" });
  },

  // -----------------------------------
  // 3. Cartera (Cuentas por Cobrar)
  // -----------------------------------

  /**
   * Obtiene el listado de facturas y cuentas por cobrar pendientes.
   */
  getCustomerReceivables: async (filters = {}, page = 1) => {
    let endpoint = "receivables/marketplace/portfolio/";
    const params = new URLSearchParams();
    if (filters.status) params.append("status", filters.status);
    if (filters.search) params.append("search", filters.search);
    if (page) params.append("page", String(page));

    if (params.toString()) endpoint += `?${params.toString()}`;
    return await uvaFetch(endpoint, { method: "GET" });
  },

  /**
   * Obtiene el resumen de cartera (saldo total, vencido, por vencer y cupo disponible).
   */
  getCustomerReceivablesSummary: async () => {
    return await uvaFetch("receivables/marketplace/portfolio/summary/", { method: "GET" });
  },

  /**
   * Obtiene los recibos de caja / abonos efectuados por el cliente.
   */
  getCustomerPaymentReceipts: async (page = 1) => {
    let endpoint = "receivables/marketplace/portfolio/receipts/";
    if (page > 1) endpoint += `?page=${page}`;
    return await uvaFetch(endpoint, { method: "GET" });
  },

  // -----------------------------------
  // 4. Lista de Precios B2B Mayorista
  // -----------------------------------

  /**
   * Consulta la lista de precios B2B oficial con precios netos asignados al cliente.
   */
  getB2BPriceList: async (filters = {}, search = "", page = 1, pageSize = 50) => {
    let endpoint = "marketplace/b2b/price-list/";
    const params = new URLSearchParams();
    if (page) params.append("page", String(page));
    if (pageSize) params.append("page_size", String(pageSize));
    if (filters.line) params.append("line", filters.line);
    if (filters.group) params.append("group", filters.group);
    if (filters.subgroup) params.append("subgroup", filters.subgroup);
    if (filters.brand) params.append("brand", filters.brand);
    if (search) params.append("search", search);

    if (params.toString()) endpoint += `?${params.toString()}`;
    return await uvaFetch(endpoint, { method: "GET" });
  },

  // -----------------------------------
  // 5. Autenticación y Perfil
  // -----------------------------------

  /**
   * Inicio de sesión para clientes del Marketplace (acepta Correo o Cédula/NIT).
   */
  login: async (identifier, password) => {
    const cleanId = String(identifier || "").trim();
    return await uvaFetch("administration/auth/marketplace/login/", {
      method: "POST",
      skipAuth: true,
      body: {
        email: cleanId,
        username: cleanId,
        id_number: cleanId,
        password,
      },
    });
  },

  /**
   * Registro rápido de nuevo cliente o invitado en el Marketplace.
   */
  register: async (customerData) => {
    return await uvaFetch("administration/auth/register/", {
      method: "POST",
      skipAuth: true,
      body: customerData,
    });
  },

  /**
   * Perfil del cliente autenticado.
   */
  getProfile: async () => {
    return await uvaFetch("administration/auth/marketplace/profile/", { method: "GET" });
  },

  /**
   * Actualización del perfil del cliente.
   */
  updateProfile: async (data) => {
    return await uvaFetch("administration/auth/marketplace/profile/", {
      method: "PUT",
      body: data,
    });
  },

  /**
   * Direcciones de entrega guardadas del cliente.
   */
  getAddresses: async () => {
    return await uvaFetch("administration/auth/marketplace/addresses/", { method: "GET" });
  },

  /**
   * Guardar nueva dirección de entrega.
   */
  createAddress: async (addressData) => {
    return await uvaFetch("administration/auth/marketplace/addresses/", {
      method: "POST",
      body: addressData,
    });
  },

  // -----------------------------------
  // 6. Parámetros Geográficos (DANE)
  // -----------------------------------
  getDepartments: async (countryCode = "CO") => {
    return await uvaFetch(`geo/?country=${countryCode}`, { skipAuth: true });
  },

  getCities: async (departmentCode) => {
    if (!departmentCode) return [];
    return await uvaFetch(`geo/?department=${departmentCode}`, { skipAuth: true });
  },
};
